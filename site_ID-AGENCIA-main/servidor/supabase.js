// Acesso ao Supabase a partir da camada /api.
//
// Duas chaves, papéis separados:
//  * SUPABASE_CHAVE_SECRETA (sb_secret_…): SÓ chamadas de autenticação (login, renovação, MFA,
//    troca de senha) e as funções de segurança (espera progressiva, marcar senha trocada).
//    É exigida pelo Supabase para aceitar o IP real no cabeçalho Sb-Forwarded-For.
//  * SUPABASE_CHAVE_PUBLICAVEL (sb_publishable_…) + token do usuário: TODAS as consultas de dados.
//    Assim a RLS continua decidindo o que cada pessoa vê.
// Nenhuma das duas chega ao navegador.

export class ErroSupabase extends Error {
  constructor(status, codigo, mensagem) {
    super(mensagem || codigo || `supabase ${status}`);
    this.status = status;
    this.codigo = codigo;
  }
}

function base(env) {
  if (!env.SUPABASE_URL) throw new Error('SUPABASE_URL ausente');
  return env.SUPABASE_URL.replace(/\/+$/, '');
}

async function lerResposta(r) {
  const texto = await r.text();
  let corpo = null;
  try {
    corpo = texto ? JSON.parse(texto) : null;
  } catch {
    corpo = null;
  }
  if (!r.ok) {
    throw new ErroSupabase(r.status, corpo?.error_code || corpo?.code || corpo?.error, corpo?.msg || corpo?.message || corpo?.error_description);
  }
  return corpo;
}

// --------------------------- Auth (chave secreta + IP real) ---------------------------

function cabecalhosAuth(env, ip, tokenUsuario) {
  const h = {
    apikey: env.SUPABASE_CHAVE_SECRETA,
    'content-type': 'application/json',
  };
  if (ip) h['sb-forwarded-for'] = ip;
  if (tokenUsuario) h.authorization = `Bearer ${tokenUsuario}`;
  return h;
}

export async function entrarComSenha(env, { email, senha, ip }) {
  const r = await fetch(`${base(env)}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: cabecalhosAuth(env, ip),
    body: JSON.stringify({ email, password: senha }),
  });
  return lerResposta(r);
}

export async function renovarSessao(env, { refreshToken, ip }) {
  const r = await fetch(`${base(env)}/auth/v1/token?grant_type=refresh_token`, {
    method: 'POST',
    headers: cabecalhosAuth(env, ip),
    body: JSON.stringify({ refresh_token: refreshToken }),
  });
  return lerResposta(r);
}

export async function sair(env, { accessToken, ip, escopo = 'local' }) {
  const r = await fetch(`${base(env)}/auth/v1/logout?scope=${escopo === 'global' ? 'global' : 'local'}`, {
    method: 'POST',
    headers: cabecalhosAuth(env, ip, accessToken),
  });
  if (!r.ok && r.status !== 401 && r.status !== 404) await lerResposta(r);
}

export async function listarFatores(env, { accessToken, ip }) {
  const r = await fetch(`${base(env)}/auth/v1/user`, { headers: cabecalhosAuth(env, ip, accessToken) });
  const usuario = await lerResposta(r);
  return (usuario?.factors || []).filter((f) => f.factor_type === 'totp');
}

export async function removerFator(env, { accessToken, ip, fatorId }) {
  const r = await fetch(`${base(env)}/auth/v1/factors/${encodeURIComponent(fatorId)}`, {
    method: 'DELETE',
    headers: cabecalhosAuth(env, ip, accessToken),
  });
  return lerResposta(r);
}

export async function cadastrarFatorTotp(env, { accessToken, ip }) {
  const r = await fetch(`${base(env)}/auth/v1/factors`, {
    method: 'POST',
    headers: cabecalhosAuth(env, ip, accessToken),
    body: JSON.stringify({ factor_type: 'totp', friendly_name: `Painel ID ${Date.now()}`, issuer: 'Painel ID' }),
  });
  return lerResposta(r);
}

export async function verificarFator(env, { accessToken, ip, fatorId, codigo }) {
  const desafio = await lerResposta(
    await fetch(`${base(env)}/auth/v1/factors/${encodeURIComponent(fatorId)}/challenge`, {
      method: 'POST',
      headers: cabecalhosAuth(env, ip, accessToken),
    })
  );
  const r = await fetch(`${base(env)}/auth/v1/factors/${encodeURIComponent(fatorId)}/verify`, {
    method: 'POST',
    headers: cabecalhosAuth(env, ip, accessToken),
    body: JSON.stringify({ challenge_id: desafio.id, code: codigo }),
  });
  return lerResposta(r); // nova sessão, agora aal2
}

export async function trocarSenha(env, { accessToken, ip, novaSenha }) {
  const r = await fetch(`${base(env)}/auth/v1/user`, {
    method: 'PUT',
    headers: cabecalhosAuth(env, ip, accessToken),
    body: JSON.stringify({ password: novaSenha }),
  });
  return lerResposta(r);
}

// Funções de segurança do banco (só service_role pode executar).
export async function rpcServico(env, funcao, argumentos) {
  const r = await fetch(`${base(env)}/rest/v1/rpc/${funcao}`, {
    method: 'POST',
    headers: { apikey: env.SUPABASE_CHAVE_SECRETA, 'content-type': 'application/json' },
    body: JSON.stringify(argumentos),
  });
  return lerResposta(r);
}

export async function marcarSenhaTrocada(env, userId) {
  const r = await fetch(`${base(env)}/rest/v1/perfis?user_id=eq.${encodeURIComponent(userId)}`, {
    method: 'PATCH',
    headers: { apikey: env.SUPABASE_CHAVE_SECRETA, 'content-type': 'application/json', prefer: 'return=minimal' },
    body: JSON.stringify({ precisa_trocar_senha: false }),
  });
  return lerResposta(r);
}

// --------------------------- Dados (chave publicável + token do usuário) ---------------------------

export async function consultar(env, accessToken, caminho, opcoes = {}) {
  const r = await fetch(`${base(env)}/rest/v1/${caminho}`, {
    method: opcoes.metodo || 'GET',
    headers: {
      apikey: env.SUPABASE_CHAVE_PUBLICAVEL,
      authorization: `Bearer ${accessToken}`,
      'content-type': 'application/json',
      ...(opcoes.cabecalhos || {}),
    },
    body: opcoes.corpo ? JSON.stringify(opcoes.corpo) : undefined,
  });
  return lerResposta(r);
}

// Variante de consultar() que pede a linha/linhas de volta (insert/update).
export function gravar(env, accessToken, caminho, metodo, corpo, { umObjeto = false } = {}) {
  return consultar(env, accessToken, caminho, {
    metodo,
    corpo,
    cabecalhos: {
      prefer: 'return=representation',
      ...(umObjeto ? { accept: 'application/vnd.pgrst.object+json' } : {}),
    },
  });
}

export function rpc(env, accessToken, funcao, argumentos = {}) {
  return consultar(env, accessToken, `rpc/${funcao}`, { metodo: 'POST', corpo: argumentos });
}

// --------------------------- Storage (token do usuário: as políticas do bucket decidem) ---------------------------

const caminhoStorage = (caminho) => caminho.split('/').map(encodeURIComponent).join('/');

export async function enviarArquivo(env, accessToken, bucket, caminho, bytes, tipo) {
  const r = await fetch(`${base(env)}/storage/v1/object/${bucket}/${caminhoStorage(caminho)}`, {
    method: 'POST',
    headers: { apikey: env.SUPABASE_CHAVE_PUBLICAVEL, authorization: `Bearer ${accessToken}`, 'content-type': tipo, 'x-upsert': 'false' },
    body: bytes,
  });
  return lerResposta(r);
}

export async function baixarArquivo(env, accessToken, bucket, caminho) {
  const r = await fetch(`${base(env)}/storage/v1/object/authenticated/${bucket}/${caminhoStorage(caminho)}`, {
    headers: { apikey: env.SUPABASE_CHAVE_PUBLICAVEL, authorization: `Bearer ${accessToken}` },
  });
  if (!r.ok) {
    await r.body?.cancel();
    return null;
  }
  return new Uint8Array(await r.arrayBuffer());
}

export async function removerArquivo(env, accessToken, bucket, caminho) {
  const r = await fetch(`${base(env)}/storage/v1/object/${bucket}/${caminhoStorage(caminho)}`, {
    method: 'DELETE',
    headers: { apikey: env.SUPABASE_CHAVE_PUBLICAVEL, authorization: `Bearer ${accessToken}` },
  });
  if (!r.ok) await r.body?.cancel();
  return r.ok;
}

// --------------------------- Auth Admin (chave secreta) ---------------------------
// Só usado DEPOIS de o banco confirmar is_admin() com o token da administradora.

export async function criarUsuarioAuth(env, { email, senha }) {
  const r = await fetch(`${base(env)}/auth/v1/admin/users`, {
    method: 'POST',
    headers: cabecalhosAuth(env, null),
    body: JSON.stringify({ email, password: senha, email_confirm: true }),
  });
  return lerResposta(r);
}

export async function atualizarUsuarioAuth(env, userId, campos) {
  const r = await fetch(`${base(env)}/auth/v1/admin/users/${encodeURIComponent(userId)}`, {
    method: 'PUT',
    headers: cabecalhosAuth(env, null),
    body: JSON.stringify(campos),
  });
  return lerResposta(r);
}

export async function excluirUsuarioAuth(env, userId) {
  const r = await fetch(`${base(env)}/auth/v1/admin/users/${encodeURIComponent(userId)}`, {
    method: 'DELETE',
    headers: cabecalhosAuth(env, null),
  });
  return lerResposta(r);
}
