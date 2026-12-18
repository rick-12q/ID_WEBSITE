// Rotas da camada /api (Fase 1: autenticação, MFA, troca de senha, sessão, consumo).
import { cookieApagado, erro, json, lerCorpoJson } from './http.js';
import { consultarLimite, hashConta, registrarTentativa, turnstileValido } from './limites.js';
import { problemaNaSenha } from './senha.js';
import { novaSessao, selarSessao, situacao } from './sessao.js';
import {
  cadastrarFatorTotp,
  consultar,
  entrarComSenha,
  criarUsuarioAuth,
  ErroSupabase,
  excluirUsuarioAuth,
  listarFatores,
  marcarSenhaTrocada,
  removerFator,
  rpcServico,
  sair,
  trocarSenha,
  verificarFator,
} from './supabase.js';

const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/;
const CREDENCIAIS = 'E-mail ou senha incorretos.';

function precisaSessao(data) {
  return data.sessao ? null : erro(401, 'sessao', 'Sua sessão terminou. Entre de novo.');
}

// POST /api/login  { email, senha, turnstile? }
export async function login({ request, env, data }) {
  const { dados, erro: e } = await lerCorpoJson(request);
  if (e) return erro(400, e, 'Requisição inválida.');
  const email = typeof dados.email === 'string' ? dados.email.trim().toLowerCase() : '';
  const senha = typeof dados.senha === 'string' ? dados.senha : '';
  if (!EMAIL.test(email) || !senha || senha.length > 128) return erro(400, 'campos', 'Preencha e-mail e senha.');

  const ip = data.ip;
  const conta = await hashConta(email);
  const limite = await consultarLimite(env, conta, ip);
  if (limite.espera > 0) {
    return erro(429, 'aguarde', `Muitas tentativas. Tente de novo em ${formatarEspera(limite.espera)}.`, {
      espera: limite.espera,
      exige_turnstile: limite.exigeTurnstile,
    });
  }
  if (limite.exigeTurnstile && !(await turnstileValido(env, dados.turnstile, ip))) {
    return erro(403, 'turnstile', 'Confirme que você não é um robô.', { exige_turnstile: true });
  }

  let tokens;
  try {
    tokens = await entrarComSenha(env, { email, senha, ip });
  } catch (falha) {
    if (falha instanceof ErroSupabase && falha.status === 429) {
      return erro(429, 'aguarde', 'Muitas tentativas. Tente de novo em alguns minutos.');
    }
    if (falha instanceof ErroSupabase && (falha.status === 400 || falha.status === 401 || falha.status === 403)) {
      await registrarTentativa(env, conta, ip, false);
      const depois = await consultarLimite(env, conta, ip);
      return erro(401, 'credenciais', CREDENCIAIS, { exige_turnstile: depois.exigeTurnstile });
    }
    throw falha;
  }

  await registrarTentativa(env, conta, ip, true);
  const sessao = novaSessao(tokens);
  const s = await situacao(env, sessao, ip);
  if (s.proximo === 'sem_acesso') {
    await sair(env, { accessToken: sessao.at, ip }).catch(() => {});
    return erro(401, 'credenciais', CREDENCIAIS, { exige_turnstile: false });
  }
  return json(200, { ...s, csrf: sessao.csrf, aal: sessao.aal }, { 'set-cookie': await selarSessao(sessao, env) });
}

// GET /api/sessao
export async function sessaoAtual({ env, data }) {
  const falta = precisaSessao(data);
  if (falta) return falta;
  const s = await situacao(env, data.sessao, data.ip);
  if (s.proximo === 'sem_acesso') {
    return json(401, { erro: 'sessao', mensagem: 'Acesso indisponível.' }, { 'set-cookie': cookieApagado() });
  }
  return json(200, { ...s, csrf: data.sessao.csrf, aal: data.sessao.aal });
}

// POST /api/logout  { todos? }
export async function logout({ request, env, data }) {
  const { dados } = await lerCorpoJson(request);
  if (data.sessao) {
    await sair(env, { accessToken: data.sessao.at, ip: data.ip, escopo: dados?.todos ? 'global' : 'local' }).catch(() => {});
  }
  return json(200, { ok: true }, { 'set-cookie': cookieApagado() });
}

// POST /api/mfa/cadastrar — MFA sob demanda: só para admin, e só enquanto não houver fator verificado.
// (O login não exige MFA; as operações administrativas exigem, porque o banco pede aal2.)
export async function mfaCadastrar({ env, data }) {
  const falta = precisaSessao(data);
  if (falta) return falta;
  const s = await situacao(env, data.sessao, data.ip);
  if (s.papel !== 'admin' || s.proximo === 'sem_acesso') return erro(403, 'proibido', 'O autenticador é exclusivo da equipe ID.');

  const fatores = await listarFatores(env, { accessToken: data.sessao.at, ip: data.ip });
  if (fatores.some((f) => f.status === 'verified')) return erro(409, 'estado', 'O autenticador já está cadastrado.');
  for (const f of fatores.filter((x) => x.status !== 'verified')) {
    await removerFator(env, { accessToken: data.sessao.at, ip: data.ip, fatorId: f.id }).catch(() => {});
  }
  const fator = await cadastrarFatorTotp(env, { accessToken: data.sessao.at, ip: data.ip });
  return json(200, {
    fator_id: fator.id,
    qr_code: normalizarQr(fator?.totp?.qr_code),
    segredo: fator?.totp?.secret || null,
  });
}

// GET /api/mfa/estado — admin: informa se já existe autenticador ('verificar') ou não ('cadastrar').
export async function mfaEstado({ env, data }) {
  const falta = precisaSessao(data);
  if (falta) return falta;
  const s = await situacao(env, data.sessao, data.ip);
  if (s.papel !== 'admin' || s.proximo === 'sem_acesso') return erro(403, 'proibido', 'O autenticador é exclusivo da equipe ID.');
  const fatores = await listarFatores(env, { accessToken: data.sessao.at, ip: data.ip });
  return json(200, { aal: data.sessao.aal, fator: fatores.some((f) => f.status === 'verified') ? 'verificar' : 'cadastrar' });
}

// POST /api/mfa/verificar  { codigo, fator_id? } — eleva a sessão da admin para aal2.
export async function mfaVerificar({ request, env, data }) {
  const falta = precisaSessao(data);
  if (falta) return falta;
  const atual = await situacao(env, data.sessao, data.ip);
  if (atual.papel !== 'admin' || atual.proximo === 'sem_acesso') return erro(403, 'proibido', 'O autenticador é exclusivo da equipe ID.');
  const { dados, erro: e } = await lerCorpoJson(request);
  if (e) return erro(400, e, 'Requisição inválida.');
  const codigo = String(dados.codigo || '').replace(/\s/g, '');
  if (!/^\d{6}$/.test(codigo)) return erro(400, 'codigo', 'Digite os 6 números do app autenticador.');

  const fatores = await listarFatores(env, { accessToken: data.sessao.at, ip: data.ip });
  const fator =
    fatores.find((f) => f.status === 'verified') ||
    (typeof dados.fator_id === 'string' && fatores.find((f) => f.id === dados.fator_id));
  if (!fator) return erro(409, 'estado', 'Cadastre o autenticador primeiro.');

  let tokens;
  try {
    tokens = await verificarFator(env, { accessToken: data.sessao.at, ip: data.ip, fatorId: fator.id, codigo });
  } catch (falha) {
    if (falha instanceof ErroSupabase && falha.status === 429) return erro(429, 'aguarde', 'Muitas tentativas. Aguarde um minuto.');
    if (falha instanceof ErroSupabase && falha.status >= 400 && falha.status < 500) {
      return erro(401, 'codigo', 'Código incorreto ou expirado. Confira o app e tente de novo.');
    }
    throw falha;
  }
  const sessao = novaSessao(tokens, data.sessao);
  const s = await situacao(env, sessao, data.ip);
  return json(200, { ...s, csrf: sessao.csrf, aal: sessao.aal }, { 'set-cookie': await selarSessao(sessao, env) });
}

// POST /api/senha  { atual, nova }
export async function senha({ request, env, data }) {
  const falta = precisaSessao(data);
  if (falta) return falta;
  const { dados, erro: e } = await lerCorpoJson(request);
  if (e) return erro(400, e, 'Requisição inválida.');
  const problema = problemaNaSenha(dados.nova, data.sessao.email);
  if (problema) return erro(400, 'senha_fraca', problema);
  if (dados.atual && dados.nova === dados.atual) return erro(400, 'senha_igual', 'A senha nova precisa ser diferente da atual.');

  // Primeiro acesso: a pessoa acabou de entrar com a senha temporária (sessão com menos de 30 min),
  // então não pedimos a senha atual de novo. Fora disso, a senha atual é conferida.
  const s = await situacao(env, data.sessao, data.ip);
  const primeiroAcesso = s.proximo === 'trocar_senha' && Date.now() - (data.sessao.ini || 0) < 30 * 60 * 1000;
  if (!primeiroAcesso) {
    const conta = await hashConta(data.sessao.email);
    const limite = await consultarLimite(env, conta, data.ip);
    if (limite.espera > 0) return erro(429, 'aguarde', `Muitas tentativas. Tente de novo em ${formatarEspera(limite.espera)}.`);
    try {
      await entrarComSenha(env, { email: data.sessao.email, senha: String(dados.atual || '').trim(), ip: data.ip });
    } catch (falha) {
      if (falha instanceof ErroSupabase && falha.status === 429) return erro(429, 'aguarde', 'Muitas tentativas seguidas. Aguarde alguns minutos.');
      if (falha instanceof ErroSupabase && falha.status < 500) {
        await registrarTentativa(env, conta, data.ip, false);
        return erro(401, 'senha_atual', 'A senha atual não confere.');
      }
      throw falha;
    }
  }

  try {
    await trocarSenha(env, { accessToken: data.sessao.at, ip: data.ip, novaSenha: dados.nova });
  } catch (falha) {
    const r = erroAoTrocarSenha(falha);
    if (r) return r;
    throw falha;
  }
  await marcarSenhaTrocada(env, data.sessao.uid);
  await sair(env, { accessToken: data.sessao.at, ip: data.ip, escopo: 'global' }).catch(() => {});
  return json(200, { ok: true, proximo: 'entrar' }, { 'set-cookie': cookieApagado() });
}

// GET /api/uso — o painel economiza requisições quando o consumo do dia passa de 90%.
export async function uso({ env, data }) {
  const falta = precisaSessao(data);
  if (falta) return falta;
  const r = await consultar(env, data.sessao.at, 'rpc/modo_economia', { metodo: 'POST', corpo: {} });
  return json(200, { modo_economia: r === true });
}

export function normalizarQr(qr) {
  if (typeof qr !== 'string' || !qr.startsWith('data:image/svg+xml')) return null;
  const i = qr.indexOf(',');
  if (i < 0) return null;
  const meta = qr.slice(0, i);
  let corpo = qr.slice(i + 1);
  if (meta.includes(';base64')) return /^[A-Za-z0-9+/=]+$/.test(corpo) ? qr : null;
  try {
    corpo = decodeURIComponent(corpo);
  } catch {
    // já estava cru
  }
  if (!/^\s*(<\?xml[^>]*>\s*)?<svg[\s>]/i.test(corpo)) return null;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(corpo)}`;
}

export function naoEncontrado() {
  return erro(404, 'nao_encontrado', 'Rota inexistente.');
}

function formatarEspera(s) {
  if (s < 60) return `${s} segundos`;
  const m = Math.ceil(s / 60);
  return m === 1 ? '1 minuto' : `${m} minutos`;
}

export function metodoNaoPermitido() {
  return erro(405, 'metodo', 'Método não permitido.');
}

// GET /api/eu — leve, para o site público mostrar quem está logado (mesma origem).
// Sem sessão responde 200 { logado: false } para não gerar erro no console do site.
export async function eu({ env, data }) {
  if (!data.sessao) return json(200, { logado: false }, { 'cache-control': 'no-store' });
  try {
    const s = await situacao(env, data.sessao, data.ip);
    if (s.proximo === 'sem_acesso') return json(200, { logado: false }, { 'cache-control': 'no-store' });
    let tem_logo = false;
    if (s.papel === 'cliente' && s.cliente_id) {
      const c = await consultar(env, data.sessao.at, `clientes?select=logo_path&id=eq.${encodeURIComponent(s.cliente_id)}`);
      tem_logo = Boolean(c?.[0]?.logo_path);
    }
    return json(200, { logado: true, nome: s.nome || null, papel: s.papel, cliente_id: s.cliente_id, tem_logo }, { 'cache-control': 'no-store' });
  } catch {
    return json(200, { logado: false }, { 'cache-control': 'no-store' });
  }
}

// Recusas do Supabase Auth ao trocar senha viram mensagens claras (antes caíam no erro genérico).
// A causa mais comum: requisitos de senha configurados no painel do Supabase
// (Authentication → Sign In / Providers → Email: tamanho mínimo e caracteres obrigatórios).
export function erroAoTrocarSenha(falha) {
  if (!(falha instanceof ErroSupabase)) return null;
  console.error('trocar senha', falha.status, falha.codigo, falha.message);
  if (falha.codigo === 'weak_password') {
    return erro(400, 'senha_fraca', 'O Supabase recusou esta senha por ser fraca. Use letras maiúsculas e minúsculas, números e um símbolo (ex.: !, @, #).');
  }
  if (falha.codigo === 'same_password') return erro(400, 'senha_igual', 'A senha nova precisa ser diferente da atual.');
  if (falha.codigo === 'reauthentication_needed' || falha.codigo === 'reauthentication_not_valid') {
    return erro(401, 'sessao', 'Por segurança, entre de novo e troque a senha logo em seguida.');
  }
  if (falha.status === 401 || falha.status === 403) return erro(401, 'sessao', 'Sua sessão terminou. Entre de novo.');
  if (falha.status === 422 || falha.status === 400) return erro(400, 'senha_recusada', `O Supabase recusou a troca: ${falha.message || falha.codigo}`);
  return null;
}

// POST /api/cadastro  { nome, empresa, email, senha, telefone?, turnstile? }
// O próprio cliente cria a conta. Ela nasce "aguardando aprovação": sem perfil, a RLS não libera nada.
export async function cadastro({ request, env, data }) {
  const { dados, erro: e } = await lerCorpoJson(request);
  if (e) return erro(400, e, 'Requisição inválida.');
  const txt = (v, max) => (typeof v === 'string' ? v.normalize('NFC').replace(/\s+/g, ' ').trim() : '').slice(0, max + 1);
  const nome = txt(dados.nome, 120);
  const empresa = txt(dados.empresa, 160);
  const telefone = txt(dados.telefone, 40);
  const email = typeof dados.email === 'string' ? dados.email.trim().toLowerCase() : '';
  const senha = typeof dados.senha === 'string' ? dados.senha : '';
  if (!nome || nome.length > 120) return erro(400, 'validacao', 'Informe seu nome.', { campo: 'nome' });
  if (!empresa || empresa.length > 160) return erro(400, 'validacao', 'Informe o nome da empresa.', { campo: 'empresa' });
  if (!EMAIL.test(email)) return erro(400, 'validacao', 'E-mail inválido.', { campo: 'email' });
  if (telefone && !/^[0-9+()\s.-]{8,40}$/.test(telefone)) return erro(400, 'validacao', 'Telefone inválido.', { campo: 'telefone' });
  const problema = problemaNaSenha(senha, email);
  if (problema) return erro(400, 'senha_fraca', problema, { campo: 'senha' });
  // Anti-robô: obrigatório quando o Turnstile está configurado.
  if (env.TURNSTILE_SEGREDO && !(await turnstileValido(env, dados.turnstile, data.ip))) {
    return erro(403, 'turnstile', 'Confirme que você não é um robô.', { exige_turnstile: true });
  }
  const ipHash = data.ip ? await hashConta(`cadastro:${data.ip}`) : null;

  let usuario;
  try {
    usuario = await criarUsuarioAuth(env, { email, senha });
  } catch (falha) {
    if (falha instanceof ErroSupabase && (falha.codigo === 'email_exists' || falha.status === 422)) {
      if (falha.codigo === 'weak_password') return erro(400, 'senha_fraca', 'O Supabase recusou esta senha por ser fraca. Use maiúsculas, minúsculas, números e um símbolo.', { campo: 'senha' });
      return erro(409, 'email_em_uso', 'Este e-mail já tem uma conta. Entre com ele ou use outro.', { campo: 'email' });
    }
    throw falha;
  }
  try {
    await rpcServico(env, 'criar_pedido_acesso', { p_user_id: usuario.id, p_nome: nome, p_empresa: empresa, p_email: email, p_telefone: telefone, p_ip_hash: ipHash });
  } catch (falha) {
    await excluirUsuarioAuth(env, usuario.id).catch(() => {});
    if (falha instanceof ErroSupabase && falha.message === 'limite_cadastros') return erro(429, 'limite', 'Muitos cadastros deste local hoje. Tente amanhã ou fale com a ID.');
    throw falha;
  }
  // Já entra: a tela mostra "aguardando aprovação".
  const tokens = await entrarComSenha(env, { email, senha, ip: data.ip });
  const sessao = novaSessao(tokens);
  const s = await situacao(env, sessao, data.ip);
  return json(201, { ...s, csrf: sessao.csrf }, { 'set-cookie': await selarSessao(sessao, env) });
}
