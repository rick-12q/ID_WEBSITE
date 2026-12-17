// Cifra o conteúdo do cookie de sessão com AES-GCM (256 bits).
// A chave vem do segredo SESSAO_CHAVE (base64 de 32 bytes), guardado só no Cloudflare.
// AES-GCM garante sigilo e integridade: um cookie alterado pelo navegador é recusado.

const enc = new TextEncoder();
const dec = new TextDecoder();

export function base64urlDeBytes(bytes) {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

export function bytesDeBase64url(texto) {
  const b64 = texto.replaceAll('-', '+').replaceAll('_', '/');
  const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

const cacheChaves = new Map();
async function chaveAes(segredo) {
  if (!segredo) throw new Error('SESSAO_CHAVE ausente');
  if (cacheChaves.has(segredo)) return cacheChaves.get(segredo);
  const bruta = bytesDeBase64url(segredo.replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, ''));
  if (bruta.length !== 32) throw new Error('SESSAO_CHAVE precisa ter 32 bytes');
  const chave = await crypto.subtle.importKey('raw', bruta, 'AES-GCM', false, ['encrypt', 'decrypt']);
  cacheChaves.set(segredo, chave);
  return chave;
}

// O nome do cookie entra como dado associado: um valor não pode ser trocado de cookie.
export async function selar(objeto, segredo, contexto) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const dados = enc.encode(JSON.stringify(objeto));
  const cifrado = new Uint8Array(
    await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: enc.encode(contexto) }, await chaveAes(segredo), dados)
  );
  return `v1.${base64urlDeBytes(iv)}.${base64urlDeBytes(cifrado)}`;
}

export async function abrir(texto, segredo, contexto) {
  try {
    const [versao, ivB64, dadosB64] = String(texto).split('.');
    if (versao !== 'v1' || !ivB64 || !dadosB64) return null;
    const claro = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: bytesDeBase64url(ivB64), additionalData: enc.encode(contexto) },
      await chaveAes(segredo),
      bytesDeBase64url(dadosB64)
    );
    return JSON.parse(dec.decode(claro));
  } catch {
    return null; // cookie adulterado, expirado de chave ou corrompido
  }
}

export function tokenAleatorio(bytes = 32) {
  return base64urlDeBytes(crypto.getRandomValues(new Uint8Array(bytes)));
}

// Comparação em tempo constante (evita medir quanto do token bateu).
export function iguaisSeguro(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const ba = enc.encode(a);
  const bb = enc.encode(b);
  let diff = ba.length ^ bb.length;
  const n = Math.max(ba.length, bb.length);
  for (let i = 0; i < n; i++) diff |= (ba[i] ?? 0) ^ (bb[i] ?? 0);
  return diff === 0;
}

export async function sha256Hex(texto) {
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(texto)));
  return Array.from(h, (b) => b.toString(16).padStart(2, '0')).join('');
}

// Lê o conteúdo de um JWT do Supabase SEM verificar assinatura.
// Só é usado em tokens que saíram do Supabase e voltaram dentro do cookie cifrado
// (a integridade é garantida pelo AES-GCM; o Supabase revalida a cada uso).
export function lerJwt(jwt) {
  try {
    const parte = String(jwt).split('.')[1];
    return JSON.parse(dec.decode(bytesDeBase64url(parte)));
  } catch {
    return null;
  }
}
