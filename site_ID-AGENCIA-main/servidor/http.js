// Utilitários HTTP da camada /api: respostas, cookies, origem, IP e corpo JSON.

export const COOKIE_SESSAO = '__Host-id_sessao';
export const TAMANHO_MAXIMO_CORPO = 16 * 1024;

export function json(status, corpo, cabecalhos = {}) {
  const h = new Headers({
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
  });
  for (const [k, v] of Object.entries(cabecalhos)) {
    if (Array.isArray(v)) v.forEach((x) => h.append(k, x));
    else if (v != null) h.set(k, v);
  }
  return new Response(JSON.stringify(corpo), { status, headers: h });
}

export function erro(status, codigo, mensagem, extra = {}) {
  return json(status, { erro: codigo, mensagem, ...extra });
}

export function lerCookies(request) {
  const saida = {};
  const bruto = request.headers.get('cookie') || '';
  for (const parte of bruto.split(';')) {
    const i = parte.indexOf('=');
    if (i < 0) continue;
    const nome = parte.slice(0, i).trim();
    if (nome && !(nome in saida)) saida[nome] = parte.slice(i + 1).trim();
  }
  return saida;
}

// __Host- exige Secure, Path=/ e nenhum Domain: o cookie fica preso a este endereço exato.
export function cookieSessao(valor, maxAgeSegundos) {
  return `${COOKIE_SESSAO}=${valor}; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=${maxAgeSegundos}`;
}

export function cookieApagado() {
  return `${COOKIE_SESSAO}=; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=0`;
}

// IP real: o Cloudflare preenche CF-Connecting-IP e sobrescreve o que vier do cliente.
// X-Forwarded-For NÃO é usado (pode ser forjado).
export function ipDoCliente(request) {
  const ip = (request.headers.get('cf-connecting-ip') || '').trim();
  return /^[0-9A-Fa-f:.]{2,45}$/.test(ip) ? ip : null;
}

// Requisições que alteram dados precisam vir do próprio painel.
export function origemValida(request, env) {
  const propria = new URL(request.url).origin;
  const permitidas = new Set([propria, ...String(env.ORIGENS_PERMITIDAS || '').split(',').map((s) => s.trim()).filter(Boolean)]);
  const origem = request.headers.get('origin');
  if (!origem || !permitidas.has(origem)) return false;
  const site = request.headers.get('sec-fetch-site');
  if (site && site !== 'same-origin') return false;
  return true;
}

export async function lerCorpoJson(request, limite = TAMANHO_MAXIMO_CORPO) {
  const tipo = request.headers.get('content-type') || '';
  if (!tipo.toLowerCase().startsWith('application/json')) return { erro: 'tipo_invalido' };
  const tamanho = Number(request.headers.get('content-length') || 0);
  if (tamanho > limite) return { erro: 'corpo_grande' };
  const bytes = new Uint8Array(await request.arrayBuffer());
  if (bytes.byteLength > limite) return { erro: 'corpo_grande' };
  try {
    const dados = JSON.parse(new TextDecoder().decode(bytes) || '{}');
    if (!dados || typeof dados !== 'object' || Array.isArray(dados)) return { erro: 'json_invalido' };
    return { dados };
  } catch {
    return { erro: 'json_invalido' };
  }
}

// Corpo binário (upload de imagem) com limite de tamanho.
export async function lerCorpoBinario(request, limite) {
  const tamanho = Number(request.headers.get('content-length') || 0);
  if (tamanho > limite) return { erro: 'corpo_grande' };
  const bytes = new Uint8Array(await request.arrayBuffer());
  if (!bytes.byteLength) return { erro: 'vazio' };
  if (bytes.byteLength > limite) return { erro: 'corpo_grande' };
  return { bytes };
}
