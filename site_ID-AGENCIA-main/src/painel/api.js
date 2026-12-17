// Cliente da camada /api. O navegador só conhece o token anti-CSRF (em memória).
// A sessão vive num cookie HttpOnly que o JavaScript não consegue ler.

let csrf = null;

export class ErroApi extends Error {
  constructor(status, dados) {
    super(dados?.mensagem || 'Não foi possível concluir. Tente de novo.');
    this.status = status;
    this.codigo = dados?.erro;
    this.dados = dados || {};
  }
}

export async function api(caminho, { metodo = 'GET', corpo } = {}) {
  const opcoes = { method: metodo, credentials: 'same-origin', headers: {} };
  if (metodo !== 'GET') {
    opcoes.headers['content-type'] = 'application/json';
    if (csrf) opcoes.headers['x-csrf-token'] = csrf;
    opcoes.body = JSON.stringify(corpo ?? {});
  }
  let r;
  try {
    r = await fetch(`/api/${caminho}`, opcoes);
  } catch {
    throw new ErroApi(0, { erro: 'rede', mensagem: 'Sem conexão. Confira a internet e tente de novo.' });
  }
  let dados = null;
  try {
    dados = await r.json();
  } catch {
    dados = null;
  }
  if (dados?.csrf) csrf = dados.csrf;
  if (!r.ok) throw new ErroApi(r.status, dados);
  return dados;
}

export function esquecerCsrf() {
  csrf = null;
}

// Para onde cada "próximo passo" leva.
export function rotaDoPasso(s) {
  switch (s?.proximo) {
    case 'cadastrar_mfa':
      return '/mfa/cadastrar';
    case 'verificar_mfa':
      return '/mfa/verificar';
    case 'trocar_senha':
      return '/senha';
    case 'pronto':
      return s.papel === 'admin' ? '/admin' : '/cliente';
    default:
      return '/entrar';
  }
}
