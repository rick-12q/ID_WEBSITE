// Sessão em cookie HttpOnly cifrado. O navegador nunca vê um token.
import { abrir, lerJwt, selar, tokenAleatorio } from './cripto.js';
import { COOKIE_SESSAO, cookieApagado, cookieSessao, lerCookies } from './http.js';
import { consultar, renovarSessao } from './supabase.js';

export const INATIVIDADE_MS = 4 * 60 * 60 * 1000; // 4 h sem uso encerram a sessão
export const DURACAO_MAXIMA_MS = 7 * 24 * 60 * 60 * 1000; // 7 dias, mesmo com uso
const RENOVAR_ANTES_S = 60; // renova o token 1 min antes de vencer
const TOCAR_A_CADA_MS = 5 * 60 * 1000; // atualiza "última atividade" no máximo a cada 5 min

function agora() {
  return Date.now();
}

export function novaSessao(tokens, anterior = null) {
  const claims = lerJwt(tokens.access_token) || {};
  const t = agora();
  return {
    v: 1,
    at: tokens.access_token,
    rt: tokens.refresh_token,
    exp: claims.exp || Math.floor(t / 1000) + (tokens.expires_in || 3600),
    uid: claims.sub,
    email: claims.email,
    aal: claims.aal || 'aal1',
    csrf: anterior?.csrf || tokenAleatorio(32),
    ini: anterior?.ini || t,
    ult: t,
  };
}

export async function selarSessao(sessao, env) {
  const valor = await selar(sessao, env.SESSAO_CHAVE, COOKIE_SESSAO);
  const restante = Math.max(0, Math.floor((sessao.ini + DURACAO_MAXIMA_MS - agora()) / 1000));
  return cookieSessao(valor, restante);
}

// Lê, valida, renova se preciso. Devolve { sessao, setCookie }.
// sessao = null quando não há sessão válida (setCookie apaga o cookie velho, se existia).
export async function obterSessao(request, env, ip) {
  const bruto = lerCookies(request)[COOKIE_SESSAO];
  if (!bruto) return { sessao: null, setCookie: null };

  let sessao = await abrir(bruto, env.SESSAO_CHAVE, COOKIE_SESSAO);
  const t = agora();
  if (!sessao || sessao.v !== 1 || !sessao.at || !sessao.rt) return { sessao: null, setCookie: cookieApagado() };
  if (t - sessao.ini > DURACAO_MAXIMA_MS || t - sessao.ult > INATIVIDADE_MS) {
    return { sessao: null, setCookie: cookieApagado(), motivo: 'expirada' };
  }

  let mudou = false;
  if (sessao.exp - Math.floor(t / 1000) < RENOVAR_ANTES_S) {
    try {
      const tokens = await renovarSessao(env, { refreshToken: sessao.rt, ip });
      sessao = novaSessao(tokens, sessao);
      mudou = true;
    } catch {
      // Token de renovação revogado (logout em outro aparelho, suspensão, troca de senha).
      return { sessao: null, setCookie: cookieApagado(), motivo: 'revogada' };
    }
  }
  if (t - sessao.ult > TOCAR_A_CADA_MS) {
    sessao.ult = t;
    mudou = true;
  }
  return { sessao, setCookie: mudou ? await selarSessao(sessao, env) : null };
}

// Decide o próximo passo após login ou recarga. MFA administrativo está temporariamente
// fora do fluxo obrigatório; os fatores cadastrados no Supabase não são removidos.
export async function situacao(env, sessao, ip) {
  const perfis = await consultar(
    env,
    sessao.at,
    `perfis?select=papel,nome,cliente_id,precisa_trocar_senha&user_id=eq.${encodeURIComponent(sessao.uid)}`
  );
  const perfil = perfis?.[0];
  if (!perfil) {
    // Conta criada pelo próprio cliente, esperando a aprovação da equipe.
    const pedidos = await consultar(env, sessao.at, `pedidos_acesso?select=nome,empresa,status&user_id=eq.${encodeURIComponent(sessao.uid)}`).catch(() => null);
    const pedido = pedidos?.[0];
    if (pedido?.status === 'pendente') return { papel: 'cliente', nome: pedido.nome, empresa: pedido.empresa, proximo: 'aguardando_aprovacao' };
    return { proximo: 'sem_acesso' };
  }

  if (perfil.papel !== 'admin') {
    // Cliente suspenso ou arquivado: a RLS não devolve o próprio cliente.
    const clientes = await consultar(env, sessao.at, `clientes?select=id&id=eq.${encodeURIComponent(perfil.cliente_id)}`);
    if (!clientes?.length) return { papel: 'cliente', proximo: 'sem_acesso' };
  }
  const base = { papel: perfil.papel, nome: perfil.nome, cliente_id: perfil.cliente_id || null };
  if (perfil.precisa_trocar_senha) return { ...base, proximo: 'trocar_senha' };
  return { ...base, proximo: 'pronto' };
}
