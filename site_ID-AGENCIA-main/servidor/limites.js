// Espera progressiva de login e Turnstile.
// A regra (quantas falhas → quanto esperar) mora no banco: public.verificar_login / registrar_login.
import { sha256Hex } from './cripto.js';
import { rpcServico } from './supabase.js';

// A conta é identificada por hash do e-mail: o e-mail não fica guardado na tabela de tentativas.
export function hashConta(email) {
  return sha256Hex(String(email).trim().toLowerCase());
}

export async function consultarLimite(env, conta, ip) {
  const linhas = await rpcServico(env, 'verificar_login', { p_conta: conta, p_ip: ip || 'desconhecido' });
  const l = Array.isArray(linhas) ? linhas[0] : linhas;
  return { espera: Number(l?.espera_segundos || 0), exigeTurnstile: Boolean(l?.exige_turnstile) };
}

export async function registrarTentativa(env, conta, ip, sucesso) {
  await rpcServico(env, 'registrar_login', { p_conta: conta, p_ip: ip || 'desconhecido', p_sucesso: sucesso });
}

// O widget só funciona com as duas chaves: a pública (vai para o navegador) e o segredo.
// TURNSTILE_SITE_KEY é lida em tempo de execução: basta cadastrar no Cloudflare, sem recompilar.
export function turnstileConfigurado(env) {
  return Boolean(env.TURNSTILE_SEGREDO && env.TURNSTILE_SITE_KEY);
}

// Valida o token do Turnstile no servidor. Sem segredo configurado, recusa
// (exceto em desenvolvimento local explícito, onde se usam as chaves de teste do Cloudflare).
export async function turnstileValido(env, token, ip) {
  if (!env.TURNSTILE_SEGREDO) return false;
  if (typeof token !== 'string' || token.length < 10 || token.length > 2048) return false;
  const corpo = new FormData();
  corpo.append('secret', env.TURNSTILE_SEGREDO);
  corpo.append('response', token);
  if (ip) corpo.append('remoteip', ip);
  try {
    const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: corpo });
    const dados = await r.json();
    return dados?.success === true;
  } catch {
    return false;
  }
}
