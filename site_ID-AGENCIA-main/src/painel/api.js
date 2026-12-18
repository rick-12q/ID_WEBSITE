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

// MFA sob demanda: quando uma operação administrativa responde "mfa_necessario",
// o painel pede o código (modal) e repete a operação uma única vez.
let confirmadorMfa = null;
let confirmacaoEmAndamento = null;
export function definirConfirmadorMfa(fn) {
  confirmadorMfa = fn;
}

async function pedirMfa(fator) {
  if (!confirmadorMfa) return false;
  // Várias chamadas ao mesmo tempo compartilham um único pedido de código.
  if (!confirmacaoEmAndamento) {
    confirmacaoEmAndamento = Promise.resolve(confirmadorMfa(fator)).finally(() => {
      confirmacaoEmAndamento = null;
    });
  }
  return confirmacaoEmAndamento;
}

async function chamar(caminho, { metodo = 'GET', corpo, arquivo }) {
  const opcoes = { method: metodo, credentials: 'same-origin', headers: {} };
  if (metodo !== 'GET') {
    if (csrf) opcoes.headers['x-csrf-token'] = csrf;
    if (arquivo) {
      opcoes.headers['content-type'] = arquivo.type || 'application/octet-stream';
      opcoes.body = arquivo;
    } else {
      opcoes.headers['content-type'] = 'application/json';
      opcoes.body = JSON.stringify(corpo ?? {});
    }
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

export async function api(caminho, opcoes = {}) {
  try {
    return await chamar(caminho, opcoes);
  } catch (falha) {
    if (falha.codigo === 'mfa_necessario' && !opcoes.semRepetir) {
      const confirmou = await pedirMfa(falha.dados.fator);
      if (confirmou) return chamar(caminho, opcoes);
    }
    throw falha;
  }
}

// Monta query string sem valores vazios.
export function qs(parametros) {
  const u = new URLSearchParams();
  for (const [k, v] of Object.entries(parametros || {})) if (v !== undefined && v !== null && v !== '') u.set(k, v);
  const t = u.toString();
  return t ? `?${t}` : '';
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
    case 'aguardando_aprovacao':
      return '/aguardando';
    case 'pronto':
      return s.papel === 'admin' ? '/admin' : '/cliente';
    default:
      return '/entrar';
  }
}
