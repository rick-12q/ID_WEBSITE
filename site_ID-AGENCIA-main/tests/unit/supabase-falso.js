// Supabase falso para testar a camada /api sem rede.
// Registra cada chamada para os testes conferirem cabeçalhos e chaves usadas.

const b64url = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
export function jwtFalso(claims) {
  return `${b64url({ alg: 'HS256', typ: 'JWT' })}.${b64url(claims)}.assinatura`;
}

// Formato real do Supabase: SVG sem codificação dentro da data: URI (com # nas cores).
export const QR_CRU =
  'data:image/svg+xml;utf-8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 21 21" shape-rendering="crispEdges"><rect width="21" height="21" fill="#ffffff"/><path fill="#000000" d="M1 1h7v7H1zM13 1h7v7h-7zM1 13h7v7H1zM2 2v5h5V2zM14 2v5h5V2zM2 14v5h5v-5zM3 3h3v3H3zM15 3h3v3h-3zM3 15h3v3H3zM9 1h1v2H9zM11 2h1v3h-1zM9 9h3v1H9zM13 9h2v2h-2zM16 10h4v1h-4zM9 12h1v3H9zM11 13h3v1h-3zM15 13h1v4h-1zM17 15h3v1h-3zM10 17h2v3h-2zM13 18h4v2h-4zM18 18h2v2h-2z"/></svg>';

export const ENV = {
  SUPABASE_URL: 'https://projeto.supabase.co',
  SUPABASE_CHAVE_PUBLICAVEL: 'sb_publishable_teste',
  SUPABASE_CHAVE_SECRETA: 'sb_secret_teste',
  SESSAO_CHAVE: Buffer.alloc(32, 7).toString('base64'),
  TURNSTILE_SEGREDO: 'segredo-turnstile',
  TURNSTILE_SITE_KEY: '0x4AAAAAAAteste',
};

// `envolver` permite que os testes registrem as chamadas (vi.fn); fora do Vitest, usa a função crua.
export function criarSupabaseFalso(envolver = (f) => f) {
  const estado = {
    chamadas: [],
    usuarios: {
      'cliente@teste.local': { id: 'u-cliente', senha: 'senha-temporaria-1', perfil: { papel: 'cliente', nome: 'Cliente', cliente_id: 'c-1', precisa_trocar_senha: true }, fatores: [] },
      'admin@teste.local': { id: 'u-admin', senha: 'senha-admin-forte', perfil: { papel: 'admin', nome: 'Duda', cliente_id: null, precisa_trocar_senha: false }, fatores: [] },
      'semperfil@teste.local': { id: 'u-sem', senha: 'senha-sem-perfil', perfil: null, fatores: [] },
    },
    clientesAtivos: new Set(['c-1']),
    tentativas: new Map(),
    refreshValidos: new Map(),
    modoEconomia: false,
    expiraEm: 3600,
    turnstileOk: true,
  };

  const porId = (id) => Object.entries(estado.usuarios).find(([, u]) => u.id === id);
  const porToken = (auth) => {
    const claims = auth ? JSON.parse(Buffer.from(auth.replace('Bearer ', '').split('.')[1], 'base64url')) : null;
    return claims ? { claims, par: porId(claims.sub) } : null;
  };
  let seq = 0;
  function emitir(email, aal = 'aal1') {
    const u = estado.usuarios[email];
    const rt = `rt-${++seq}`;
    estado.refreshValidos.set(rt, { email, aal });
    return {
      access_token: jwtFalso({ sub: u.id, email, aal, exp: Math.floor(Date.now() / 1000) + estado.expiraEm }),
      refresh_token: rt,
      expires_in: estado.expiraEm,
    };
  }
  const resp = (status, corpo) => new Response(corpo === undefined || status === 204 ? null : JSON.stringify(corpo), { status, headers: { 'content-type': 'application/json' } });

  // Mesma regra de public.verificar_login (a regra real é testada no pgTAP).
  const esperaPor = (f) => (f >= 10 ? 900 : f >= 8 ? 300 : f >= 5 ? 60 : 0);

  const fetchFalso = envolver(async (entrada, init = {}) => {
    const url = new URL(typeof entrada === 'string' ? entrada : entrada.url);
    const metodo = (init.method || 'GET').toUpperCase();
    const h = new Headers(init.headers || {});
    const corpo = init.body && typeof init.body === 'string' ? JSON.parse(init.body) : init.body;
    estado.chamadas.push({ url: url.href, caminho: url.pathname, metodo, cabecalhos: Object.fromEntries(h), corpo });

    if (url.hostname === 'challenges.cloudflare.com') return resp(200, { success: estado.turnstileOk });

    const p = url.pathname;
    if (p === '/auth/v1/token') {
      if (h.get('apikey') !== ENV.SUPABASE_CHAVE_SECRETA) return resp(401, { msg: 'chave errada' });
      if (url.searchParams.get('grant_type') === 'password') {
        const u = estado.usuarios[corpo.email];
        if (!u || u.senha !== corpo.password) return resp(400, { error_code: 'invalid_credentials', msg: 'Invalid login credentials' });
        return resp(200, emitir(corpo.email));
      }
      const r = estado.refreshValidos.get(corpo.refresh_token);
      if (!r) return resp(400, { error_code: 'refresh_token_not_found' });
      estado.refreshValidos.delete(corpo.refresh_token);
      return resp(200, emitir(r.email, r.aal));
    }
    if (p === '/auth/v1/logout') {
      const t = porToken(h.get('authorization'));
      if (t && url.searchParams.get('scope') === 'global') {
        for (const [k, v] of estado.refreshValidos) if (v.email === t.par[0]) estado.refreshValidos.delete(k);
      }
      return resp(204);
    }
    if (p === '/auth/v1/user') {
      const t = porToken(h.get('authorization'));
      if (!t?.par) return resp(401, { msg: 'jwt' });
      if (metodo === 'PUT') {
        t.par[1].senha = corpo.password;
        return resp(200, { id: t.par[1].id });
      }
      return resp(200, { id: t.par[1].id, factors: t.par[1].fatores });
    }
    if (p === '/auth/v1/factors' && metodo === 'POST') {
      const t = porToken(h.get('authorization'));
      const f = { id: `f-${++seq}`, factor_type: 'totp', status: 'unverified' };
      t.par[1].fatores.push(f);
      return resp(200, { id: f.id, type: 'totp', totp: { qr_code: QR_CRU, secret: 'SEGREDO', uri: 'otpauth://x' } });
    }
    const m = p.match(/^\/auth\/v1\/factors\/([^/]+)(?:\/(challenge|verify))?$/);
    if (m) {
      const t = porToken(h.get('authorization'));
      const f = t.par[1].fatores.find((x) => x.id === m[1]);
      if (!f) return resp(404, { msg: 'fator' });
      if (!m[2] && metodo === 'DELETE') {
        t.par[1].fatores = t.par[1].fatores.filter((x) => x !== f);
        return resp(200, { id: f.id });
      }
      if (m[2] === 'challenge') return resp(200, { id: 'desafio-1' });
      if (corpo.code !== '123456') return resp(422, { error_code: 'mfa_verification_failed' });
      f.status = 'verified';
      return resp(200, emitir(t.par[0], 'aal2'));
    }
    if (p === '/rest/v1/rpc/verificar_login' || p === '/rest/v1/rpc/registrar_login') {
      if (h.get('apikey') !== ENV.SUPABASE_CHAVE_SECRETA) return resp(401, { message: 'permission denied' });
      const ci = `${corpo.p_conta}|${corpo.p_ip}`;
      if (p.endsWith('registrar_login')) {
        if (corpo.p_sucesso) {
          estado.tentativas.delete(`ci:${ci}`);
          estado.tentativas.delete(`c:${corpo.p_conta}`);
        } else {
          for (const k of [`ci:${ci}`, `c:${corpo.p_conta}`, `i:${corpo.p_ip}`]) estado.tentativas.set(k, (estado.tentativas.get(k) || 0) + 1);
        }
        return resp(204);
      }
      const fci = estado.tentativas.get(`ci:${ci}`) || 0;
      const fc = estado.tentativas.get(`c:${corpo.p_conta}`) || 0;
      const fi = estado.tentativas.get(`i:${corpo.p_ip}`) || 0;
      return resp(200, [{ espera_segundos: esperaPor(fci), exige_turnstile: fci >= 3 || fc >= 3 || fi >= 10 }]);
    }
    if (p === '/rest/v1/perfis') {
      const uid = url.searchParams.get('user_id')?.replace('eq.', '');
      const par = porId(uid);
      if (metodo === 'PATCH') {
        if (h.get('apikey') !== ENV.SUPABASE_CHAVE_SECRETA) return resp(401, {});
        Object.assign(par[1].perfil, corpo);
        return resp(204);
      }
      if (h.get('apikey') !== ENV.SUPABASE_CHAVE_PUBLICAVEL) return resp(401, {});
      const t = porToken(h.get('authorization'));
      // RLS simulada: só o próprio perfil.
      return resp(200, t?.claims.sub === uid && par?.[1].perfil ? [par[1].perfil] : []);
    }
    if (p === '/rest/v1/clientes') {
      const id = url.searchParams.get('id')?.replace('eq.', '');
      return resp(200, estado.clientesAtivos.has(id) ? [{ id }] : []);
    }
    if (p === '/rest/v1/rpc/modo_economia') return resp(200, estado.modoEconomia);
    return resp(404, { msg: `rota falsa inexistente ${metodo} ${p}` });
  });

  return { estado, fetchFalso };
}
