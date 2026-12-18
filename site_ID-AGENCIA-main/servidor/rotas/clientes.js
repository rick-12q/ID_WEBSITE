// Fase 2 · Clientes, acessos, logos, histórico e dashboards.
import { confirmarAdminNoBanco } from '../autorizacao.js';
import { eq, rotaAdmin, rotaCliente, rotaLogado } from '../base.js';
import { erro, json, lerCorpoBinario } from '../http.js';
import { erroAoTrocarSenha } from '../rotas.js';
import {
  atualizarUsuarioAuth,
  baixarArquivo,
  consultar,
  criarUsuarioAuth,
  enviarArquivo,
  ErroSupabase,
  excluirUsuarioAuth,
  gravar,
  removerArquivo,
  rpc,
} from '../supabase.js';
import { senhaTemporaria, tipoDeImagem, v } from '../validacao.js';

const CAMPOS_CLIENTE = 'id,nome_empresa,contato_nome,contato_email,contato_telefone,cor_primaria,cor_secundaria,instagram,logo_path,status,criado_em,atualizado_em,arquivado_em';
const STATUS = ['ativo', 'suspenso', 'arquivado'];
const LOGO_MAX = 2 * 1024 * 1024;

function dadosDoCliente(corpo, { parcial = false } = {}) {
  const d = {};
  const tem = (k) => !parcial || Object.prototype.hasOwnProperty.call(corpo, k);
  if (tem('nome_empresa')) d.nome_empresa = v.texto('nome_empresa', corpo.nome_empresa, { obrigatorio: true, max: 160, rotulo: 'o nome da empresa' });
  if (tem('contato_nome')) d.contato_nome = v.texto('contato_nome', corpo.contato_nome, { max: 160, rotulo: 'o nome do contato' });
  if (tem('contato_email')) d.contato_email = v.email('contato_email', corpo.contato_email);
  if (tem('contato_telefone')) d.contato_telefone = v.telefone('contato_telefone', corpo.contato_telefone);
  if (tem('cor_primaria')) d.cor_primaria = v.cor('cor_primaria', corpo.cor_primaria);
  if (tem('cor_secundaria')) d.cor_secundaria = v.cor('cor_secundaria', corpo.cor_secundaria);
  if (tem('instagram')) d.instagram = v.instagram('instagram', corpo.instagram);
  return d;
}

// ------------------------------------------------------------------ dashboards
export const resumoAdmin = rotaAdmin(async ({ env, token }) => {
  const [resumo, uso] = await Promise.all([
    rpc(env, token, 'resumo_admin'),
    consultar(env, token, 'uso_cloudflare?select=dia,requisicoes,limite&order=dia.desc&limit=1'),
  ]);
  return json(200, { resumo, uso: uso?.[0] || null });
});

export const resumoCliente = rotaCliente(async ({ env, token }) => {
  const resumo = await rpc(env, token, 'resumo_cliente');
  return json(200, { resumo });
});

// Dados da própria empresa (cliente) — a RLS só devolve a linha dele.
export const minhaEmpresa = rotaCliente(async ({ env, token, situacao }) => {
  const r = await consultar(env, token, `clientes?select=id,nome_empresa,cor_primaria,cor_secundaria,instagram,logo_path&id=${eq(situacao.cliente_id)}`);
  if (!r?.length) return erro(404, 'nao_encontrado', 'Empresa não encontrada.');
  const { logo_path, ...resto } = r[0];
  return json(200, { empresa: { ...resto, tem_logo: Boolean(logo_path) } });
});

// ------------------------------------------------------------------ CRUD
export const listarClientes = rotaAdmin(async ({ env, token, url }) => {
  const filtros = [];
  const status = url.searchParams.get('status');
  if (status) filtros.push(`status=${eq(v.opcao('status', status, STATUS))}`);
  else filtros.push('status=neq.arquivado');
  const busca = v.texto('busca', url.searchParams.get('busca'), { max: 80 });
  if (busca) filtros.push(`nome_empresa=ilike.${encodeURIComponent(`*${busca.replace(/[*%_,()\\]/g, ' ')}*`)}`);
  const [clientes, perfis] = await Promise.all([
    consultar(env, token, `clientes?select=${CAMPOS_CLIENTE}&${filtros.join('&')}&order=nome_empresa.asc&limit=500`),
    consultar(env, token, 'perfis?select=cliente_id,precisa_trocar_senha&papel=eq.cliente'),
  ]);
  const acessos = new Map((perfis || []).map((p) => [p.cliente_id, p]));
  return json(200, {
    clientes: clientes.map(({ logo_path, ...c }) => ({
      ...c,
      tem_logo: Boolean(logo_path),
      acesso: acessos.has(c.id) ? (acessos.get(c.id).precisa_trocar_senha ? 'pendente' : 'ativo') : 'sem_acesso',
    })),
  });
});

export const criarCliente = rotaAdmin(async ({ env, token, corpo }) => {
  const dados = dadosDoCliente(corpo);
  const criado = await gravar(env, token, `clientes?select=${CAMPOS_CLIENTE}`, 'POST', dados, { umObjeto: true });
  return json(201, { cliente: criado });
});

export const obterCliente = rotaAdmin(async ({ env, token, params }) => {
  const id = v.uuid('id', params.id);
  const [clientes, acesso] = await Promise.all([
    consultar(env, token, `clientes?select=${CAMPOS_CLIENTE}&id=${eq(id)}`),
    rpc(env, token, 'acesso_do_cliente', { p_cliente_id: id }),
  ]);
  if (!clientes?.length) return erro(404, 'nao_encontrado', 'Cliente não encontrado.');
  const { logo_path, ...cliente } = clientes[0];
  return json(200, { cliente: { ...cliente, tem_logo: Boolean(logo_path) }, acesso: acesso?.[0] || null });
});

export const editarCliente = rotaAdmin(async ({ env, token, params, corpo }) => {
  const id = v.uuid('id', params.id);
  const dados = dadosDoCliente(corpo, { parcial: true });
  if (!Object.keys(dados).length) return erro(400, 'validacao', 'Nada para alterar.');
  const r = await gravar(env, token, `clientes?id=${eq(id)}&select=${CAMPOS_CLIENTE}`, 'PATCH', dados);
  if (!r?.length) return erro(404, 'nao_encontrado', 'Cliente não encontrado.');
  return json(200, { cliente: r[0] });
});

// Suspender/reativar/arquivar. O banco é a barreira (meu_cliente_id() só vale com status ativo);
// o bloqueio no Auth é uma camada extra que também derruba sessões abertas.
export const alterarStatus = rotaAdmin(async ({ env, token, params, corpo, data }) => {
  const id = v.uuid('id', params.id);
  const status = v.opcao('status', corpo.status, STATUS, { rotulo: 'o status' });
  const r = await gravar(env, token, `clientes?id=${eq(id)}&select=id,status`, 'PATCH', {
    status,
    arquivado_em: status === 'arquivado' ? new Date().toISOString() : null,
  });
  if (!r?.length) return erro(404, 'nao_encontrado', 'Cliente não encontrado.');

  const acesso = (await rpc(env, token, 'acesso_do_cliente', { p_cliente_id: id }))?.[0];
  let acessoBloqueado = null;
  if (acesso && (await confirmarAdminNoBanco(env, data.sessao))) {
    try {
      await atualizarUsuarioAuth(env, acesso.user_id, { ban_duration: status === 'ativo' ? 'none' : '876000h' });
      acessoBloqueado = status !== 'ativo';
    } catch (falha) {
      console.error('ban', falha?.status, falha?.codigo);
      return json(200, { status, aviso: 'Status alterado. O bloqueio do login não foi confirmado; o banco já nega o acesso aos dados.' });
    }
  }
  return json(200, { status, acesso_bloqueado: acessoBloqueado });
});

export const excluirCliente = rotaAdmin(async ({ env, token, params }) => {
  const id = v.uuid('id', params.id);
  await rpc(env, token, 'excluir_cliente_sem_dados', { p_cliente_id: id });
  return json(200, { ok: true });
});

export const historicoCliente = rotaAdmin(async ({ env, token, params, url }) => {
  const id = v.uuid('id', params.id);
  const limite = v.inteiro('limite', url.searchParams.get('limite'), { min: 1, max: 200 }) || 50;
  const itens = await rpc(env, token, 'historico_do_cliente', { p_cliente_id: id, p_limite: limite });
  return json(200, { historico: itens || [] });
});

// ------------------------------------------------------------------ acesso do cliente
export const criarAcesso = rotaAdmin(async ({ env, token, params, corpo, data }) => {
  const id = v.uuid('id', params.id);
  const email = v.email('email', corpo.email, { obrigatorio: true });
  const nome = v.texto('nome', corpo.nome, { max: 120, rotulo: 'o nome' });

  if (!(await rpc(env, token, 'registrar_acao', { p_acao: 'criar_acesso', p_limite: 20, p_janela_segundos: 3600 }))) {
    return erro(429, 'limite', 'Muitas criações de acesso em pouco tempo. Aguarde e tente de novo.');
  }
  // O banco confirma que quem pede é admin (aal2) antes de qualquer uso da chave secreta.
  if (!(await confirmarAdminNoBanco(env, data.sessao))) return erro(403, 'proibido', 'Ação exclusiva da equipe ID.');
  const clientes = await consultar(env, token, `clientes?select=id,status&id=${eq(id)}`);
  if (!clientes?.length) return erro(404, 'nao_encontrado', 'Cliente não encontrado.');
  if (clientes[0].status !== 'ativo') return erro(409, 'cliente_indisponivel', 'Reative o cliente antes de criar o acesso.');
  if ((await rpc(env, token, 'acesso_do_cliente', { p_cliente_id: id }))?.length) {
    return erro(409, 'cliente_ja_tem_acesso', 'Este cliente já tem um acesso.');
  }

  const senha = senhaTemporaria();
  let usuario;
  try {
    usuario = await criarUsuarioAuth(env, { email, senha });
  } catch (falha) {
    if (falha instanceof ErroSupabase && (falha.codigo === 'email_exists' || falha.status === 422)) {
      return erro(409, 'email_em_uso', 'Este e-mail já tem uma conta. Use outro e-mail.');
    }
    throw falha;
  }
  try {
    await rpc(env, token, 'vincular_acesso_cliente', { p_user_id: usuario.id, p_cliente_id: id, p_nome: nome || '' });
  } catch (falha) {
    // Desfaz a conta criada para não deixar usuário solto no Auth.
    await excluirUsuarioAuth(env, usuario.id).catch((e) => console.error('desfazer usuário', e?.status));
    throw falha;
  }
  return json(201, { email, senha_temporaria: senha }, { 'cache-control': 'no-store' });
});

export const novaSenhaTemporaria = rotaAdmin(async ({ env, token, params, data }) => {
  const id = v.uuid('id', params.id);
  if (!(await rpc(env, token, 'registrar_acao', { p_acao: 'nova_senha', p_limite: 20, p_janela_segundos: 3600 }))) {
    return erro(429, 'limite', 'Muitas trocas de senha em pouco tempo. Aguarde e tente de novo.');
  }
  if (!(await confirmarAdminNoBanco(env, data.sessao))) return erro(403, 'proibido', 'Ação exclusiva da equipe ID.');
  const acesso = (await rpc(env, token, 'acesso_do_cliente', { p_cliente_id: id }))?.[0];
  if (!acesso) return erro(404, 'sem_acesso', 'Este cliente ainda não tem acesso.');
  const senha = senhaTemporaria();
  try {
    await atualizarUsuarioAuth(env, acesso.user_id, { password: senha });
  } catch (falha) {
    const r = erroAoTrocarSenha(falha);
    if (r) return r;
    throw falha;
  }
  await rpc(env, token, 'exigir_troca_de_senha', { p_cliente_id: id });
  return json(200, { email: acesso.email, senha_temporaria: senha }, { 'cache-control': 'no-store' });
});

// ------------------------------------------------------------------ logo
export const enviarLogo = rotaAdmin(
  async ({ env, token, params, request }) => {
    const id = v.uuid('id', params.id);
    const { bytes, erro: e } = await lerCorpoBinario(request, LOGO_MAX);
    if (e === 'corpo_grande') return erro(413, 'corpo_grande', 'A logo pode ter no máximo 2 MB.');
    if (e) return erro(400, 'vazio', 'Selecione uma imagem.');
    const imagem = tipoDeImagem(bytes);
    if (!imagem) return erro(415, 'formato', 'Use PNG, JPG ou WebP.');

    const atual = await consultar(env, token, `clientes?select=id,logo_path&id=${eq(id)}`);
    if (!atual?.length) return erro(404, 'nao_encontrado', 'Cliente não encontrado.');
    const aleatorio = [...crypto.getRandomValues(new Uint8Array(8))].map((b) => b.toString(16).padStart(2, '0')).join('');
    const caminho = `${id}/logo-${aleatorio}.${imagem.ext}`;
    await enviarArquivo(env, token, 'logos', caminho, bytes, imagem.tipo);
    try {
      await gravar(env, token, `clientes?id=${eq(id)}&select=id`, 'PATCH', { logo_path: caminho });
    } catch (falha) {
      await removerArquivo(env, token, 'logos', caminho);
      throw falha;
    }
    if (atual[0].logo_path) await removerArquivo(env, token, 'logos', atual[0].logo_path);
    return json(200, { ok: true });
  },
  { binario: true }
);

export const removerLogo = rotaAdmin(async ({ env, token, params }) => {
  const id = v.uuid('id', params.id);
  const atual = await consultar(env, token, `clientes?select=id,logo_path&id=${eq(id)}`);
  if (!atual?.length) return erro(404, 'nao_encontrado', 'Cliente não encontrado.');
  await gravar(env, token, `clientes?id=${eq(id)}&select=id`, 'PATCH', { logo_path: null });
  if (atual[0].logo_path) await removerArquivo(env, token, 'logos', atual[0].logo_path);
  return json(200, { ok: true });
});

// Serve a logo pelo próprio painel (o bucket é privado). Admin: qualquer cliente; cliente: só a dele.
export const verLogo = rotaLogado(async ({ env, token, params, situacao }) => {
  const id = v.uuid('id', params.id);
  if (situacao.papel === 'cliente' && id !== situacao.cliente_id) return erro(404, 'nao_encontrado', 'Logo não encontrada.');
  const c = await consultar(env, token, `clientes?select=logo_path&id=${eq(id)}`);
  const caminho = c?.[0]?.logo_path;
  if (!caminho) return erro(404, 'nao_encontrado', 'Logo não encontrada.');
  const bytes = await baixarArquivo(env, token, 'logos', caminho);
  const imagem = bytes && tipoDeImagem(bytes);
  if (!imagem) return erro(404, 'nao_encontrado', 'Logo não encontrada.');
  return new Response(bytes, {
    headers: {
      'content-type': imagem.tipo,
      'cache-control': 'private, max-age=300',
      'x-content-type-options': 'nosniff',
      'content-security-policy': "default-src 'none'; sandbox",
      'content-disposition': 'inline',
    },
  });
});

// ------------------------------------------------------------------ pedidos de acesso (cadastro do próprio cliente)
export const listarPedidos = rotaAdmin(async ({ env, token }) => {
  const pedidos = await consultar(env, token, 'pedidos_acesso?select=id,nome,empresa,email,telefone,status,criado_em&status=eq.pendente&order=criado_em.asc&limit=200');
  return json(200, { pedidos });
});

export const aprovarPedido = rotaAdmin(async ({ env, token, params, corpo }) => {
  const id = v.uuid('id', params.id);
  const cliente = v.uuid('cliente_id', corpo.cliente_id, { obrigatorio: false });
  const clienteId = await rpc(env, token, 'aprovar_pedido_acesso', { p_id: id, p_cliente_id: cliente });
  return json(200, { cliente_id: clienteId });
});

export const recusarPedido = rotaAdmin(async ({ env, token, params, data }) => {
  const id = v.uuid('id', params.id);
  const userId = await rpc(env, token, 'recusar_pedido_acesso', { p_id: id });
  // O banco confirmou que é admin e devolveu a conta recusada: ela é excluída do Auth.
  if (userId && (await confirmarAdminNoBanco(env, data.sessao))) {
    await excluirUsuarioAuth(env, userId).catch((e) => console.error('excluir recusado', e?.status));
  }
  return json(200, { ok: true });
});
