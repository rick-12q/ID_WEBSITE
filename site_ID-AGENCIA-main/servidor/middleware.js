// Portão de toda requisição a /api/*.
import { iguaisSeguro } from './cripto.js';
import { COOKIE_SESSAO, erro, ipDoCliente, origemValida } from './http.js';
import { obterSessao } from './sessao.js';
import { rpcServico } from './supabase.js';

const CONFIG_OBRIGATORIA = ['SUPABASE_URL', 'SUPABASE_CHAVE_PUBLICAVEL', 'SUPABASE_CHAVE_SECRETA', 'SESSAO_CHAVE'];
const SEM_SESSAO = new Set(['/api/login']); // única rota de escrita aceita sem sessão
const METODOS = new Set(['GET', 'POST']);

export async function portao(context) {
  const { request, env } = context;
  const url = new URL(request.url);

  try {
    if (CONFIG_OBRIGATORIA.some((k) => !env[k])) {
      return erro(503, 'configuracao', 'O painel ainda não foi configurado.');
    }
    contarUso(context);
    if (!METODOS.has(request.method)) return erro(405, 'metodo', 'Método não permitido.');

    const ip = ipDoCliente(request);
    context.data.ip = ip;

    if (request.method === 'POST' && !origemValida(request, env)) {
      return erro(403, 'origem', 'Origem não permitida.');
    }

    const { sessao, setCookie } = await obterSessao(request, env, ip);
    context.data.sessao = sessao;

    if (request.method === 'POST' && !SEM_SESSAO.has(url.pathname)) {
      if (!sessao) return comCookie(erro(401, 'sessao', 'Sua sessão terminou. Entre de novo.'), setCookie);
      if (!iguaisSeguro(request.headers.get('x-csrf-token') || '', sessao.csrf)) {
        return comCookie(erro(403, 'csrf', 'Requisição recusada. Recarregue a página.'), setCookie);
      }
    }

    const resposta = await context.next();
    return comCookie(resposta, setCookie);
  } catch (e) {
    console.error('api', url.pathname, e?.status || '', e?.codigo || '', e?.message || e);
    // Código de diagnóstico (sem dados sensíveis) para identificar a causa sem precisar dos logs.
    const ref = [url.pathname.replace(/[0-9a-f-]{36}/g, ':id'), e?.status, e?.codigo].filter(Boolean).join(' · ');
    return erro(500, 'interno', `Algo deu errado. Tente de novo em instantes. (ref: ${ref || e?.name || 'desconhecido'})`);
  }
}

// Cada chamada a /api/* é uma invocação de Pages Functions — é isso que conta no limite diário
// do plano Free. O painel soma 1 no banco em segundo plano (sem atrasar a resposta).
// Arquivos estáticos (site e telas do painel) não passam por aqui e não contam.
function contarUso(context) {
  if (typeof context.waitUntil !== 'function') return;
  context.waitUntil(rpcServico(context.env, 'contar_uso_cloudflare', { p_quantidade: 1 }).catch(() => {}));
}

// Acrescenta o cookie renovado, a menos que a própria rota já tenha definido o cookie de sessão.
function comCookie(resposta, setCookie) {
  if (!setCookie) return resposta;
  const r = new Response(resposta.body, resposta);
  const jaDefinido = (r.headers.get('set-cookie') || '').includes(`${COOKIE_SESSAO}=`);
  if (!jaDefinido) r.headers.append('set-cookie', setCookie);
  return r;
}
