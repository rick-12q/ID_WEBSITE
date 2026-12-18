// "Supabase local" para testes: Auth, PostgREST e Storage mínimos sobre um Postgres REAL.
//
// Por que existe: a camada /api conversa com o Supabase por HTTP. Para testar as rotas de dados
// com a RLS de verdade (e não com respostas inventadas), cada requisição de dados aqui roda
// numa transação com o mesmo papel e as mesmas claims do JWT que o Supabase usaria:
//   SET LOCAL ROLE authenticated; set_config('request.jwt.claims', <claims>, true)
// Assim, quem decide o que cada pessoa vê ou altera são as políticas das migrações.
//
// Escopo: só a parte da API do Supabase que a camada /api usa. NÃO é usado em produção.
import http from 'node:http';
import { randomBytes, randomUUID } from 'node:crypto';
import pg from 'pg';

// Mesmo formato de saída do PostgREST (to_json): datas como texto, bigint/numeric como número.
pg.types.setTypeParser(1082, (t) => t);
pg.types.setTypeParser(1114, (t) => t.replace(' ', 'T'));
pg.types.setTypeParser(1184, (t) => t.replace(' ', 'T').replace(/([+-]\d\d)$/, '$1:00'));
pg.types.setTypeParser(20, (t) => Number(t));
pg.types.setTypeParser(1700, (t) => Number(t));

export const CHAVES = { publicavel: 'sb_publishable_local', secreta: 'sb_secret_local' };
export const CODIGO_TOTP_VALIDO = '123456';

const b64url = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const jwt = (claims) => `${b64url({ alg: 'HS256', typ: 'JWT' })}.${b64url(claims)}.local`;
const lerClaims = (token) => {
  try {
    return JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString());
  } catch {
    return null;
  }
};
const ident = (nome) => {
  if (!/^[a-z_][a-z0-9_]*$/.test(nome)) throw erroHttp(400, 'PGRST100', `identificador inválido: ${nome}`);
  return `"${nome}"`;
};
function erroHttp(status, code, message) {
  const e = new Error(message);
  e.http = status;
  e.code = code;
  return e;
}

// Converte erro do Postgres no formato/status que o PostgREST usa.
function statusDoErroPg(e, autenticado) {
  const c = e.code || '';
  if (c === '42501') return autenticado ? 403 : 401;
  if (c === '23505') return 409;
  if (c === '23503') return 409;
  if (c === 'P0002') return 404;
  if (c.startsWith('22') || c.startsWith('23') || c === 'P0001' || c === '42883' || c === '42703' || c === '22P02') return 400;
  return 500;
}

export async function criarSupabaseLocal({ pgUrl = process.env.PG_URL, porta = 0 } = {}) {
  const pool = new pg.Pool({ connectionString: pgUrl, max: 8 });
  const estado = {
    senhas: new Map(), // user_id -> senha
    fatores: new Map(), // user_id -> [{id, status, factor_type}]
    desafios: new Map(),
    refresh: new Map(), // token -> { uid, aal, sessao }
    sessoesRevogadas: new Set(),
    arquivos: new Map(), // bucket/nome -> { bytes, tipo }
    seq: 0,
    chamadas: [],
  };

  async function comoPapel(papel, claims, fn) {
    const c = await pool.connect();
    try {
      await c.query('begin');
      await c.query(`set local role ${papel}`);
      await c.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify(claims || {})]);
      const r = await fn(c);
      await c.query('commit');
      return r;
    } catch (e) {
      await c.query('rollback').catch(() => {});
      throw e;
    } finally {
      c.release();
    }
  }

  async function sql(texto, params) {
    return pool.query(texto, params);
  }

  // ------------------------------------------------------------------ usuários (helpers dos testes)
  async function criarUsuario({ email, senha, papel, nome, clienteId = null, precisaTrocarSenha = false, comFator = false }) {
    const id = randomUUID();
    await sql('insert into auth.users (id, email) values ($1, $2)', [id, email]);
    estado.senhas.set(id, senha);
    estado.fatores.set(id, comFator ? [{ id: randomUUID(), factor_type: 'totp', status: 'verified' }] : []);
    if (papel) {
      await sql('insert into public.perfis (user_id, papel, cliente_id, nome, precisa_trocar_senha) values ($1,$2,$3,$4,$5)', [
        id,
        papel,
        clienteId,
        nome || null,
        precisaTrocarSenha,
      ]);
    }
    return id;
  }

  function emitir(uid, email, aal, sessao = randomUUID()) {
    const rt = `rt-${++estado.seq}-${randomBytes(6).toString('hex')}`;
    estado.refresh.set(rt, { uid, email, aal, sessao });
    const exp = Math.floor(Date.now() / 1000) + 3600;
    return {
      access_token: jwt({ sub: uid, email, role: 'authenticated', aal, session_id: sessao, exp }),
      refresh_token: rt,
      expires_in: 3600,
      token_type: 'bearer',
      user: { id: uid, email },
    };
  }

  // Token direto para testes de banco/rotas (sem passar pelo login).
  function tokenPara(uid, aal = 'aal1') {
    return emitir(uid, '', aal).access_token;
  }

  async function usuarioPorEmail(email) {
    const r = await sql('select id, email, banned_until from auth.users where lower(email) = lower($1)', [email]);
    return r.rows[0];
  }

  // ------------------------------------------------------------------ HTTP
  const servidor = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://local');
    const corpoBruto = await new Promise((ok) => {
      const partes = [];
      req.on('data', (p) => partes.push(p));
      req.on('end', () => ok(Buffer.concat(partes)));
    });
    estado.chamadas.push({ metodo: req.method, caminho: url.pathname, apikey: req.headers.apikey, ip: req.headers['sb-forwarded-for'] });
    const responder = (status, corpo, cab = {}) => {
      if (Buffer.isBuffer(corpo)) {
        res.writeHead(status, cab);
        res.end(corpo);
        return;
      }
      res.writeHead(status, { 'content-type': 'application/json', ...cab });
      res.end(status === 204 || corpo === undefined ? '' : JSON.stringify(corpo));
    };
    try {
      const apikey = req.headers.apikey;
      if (apikey !== CHAVES.publicavel && apikey !== CHAVES.secreta) return responder(401, { message: 'Invalid API key' });
      const bearer = (req.headers.authorization || '').replace(/^Bearer /, '');
      const claims = bearer ? lerClaims(bearer) : null;
      if (bearer && (!claims || claims.exp * 1000 < Date.now() || estado.sessoesRevogadas.has(claims.session_id))) {
        return responder(401, { code: 'PGRST301', message: 'JWT expired' });
      }
      const json = () => (corpoBruto.length ? JSON.parse(corpoBruto.toString()) : {});

      if (url.pathname.startsWith('/auth/v1/')) return await auth(url, req, json, claims, apikey, responder);
      if (url.pathname.startsWith('/rest/v1/')) return await rest(url, req, json, claims, apikey, responder);
      if (url.pathname.startsWith('/storage/v1/')) return await storage(url, req, corpoBruto, claims, apikey, responder);
      return responder(404, { message: 'not found' });
    } catch (e) {
      if (e.http) return responder(e.http, { code: e.code, message: e.message });
      const autenticado = true;
      return responder(statusDoErroPg(e, autenticado), { code: e.code, message: e.message, details: e.detail || null, hint: e.hint || null });
    }
  });

  // ------------------------------------------------------------------ Auth
  async function auth(url, req, json, claims, apikey, responder) {
    const p = url.pathname.slice('/auth/v1'.length);
    const m = req.method;
    if (p === '/token' && m === 'POST') {
      const tipo = url.searchParams.get('grant_type');
      const b = json();
      if (tipo === 'password') {
        const u = await usuarioPorEmail(b.email || '');
        if (!u || estado.senhas.get(u.id) !== b.password) return responder(400, { error_code: 'invalid_credentials', msg: 'Invalid login credentials' });
        if (u.banned_until && new Date(u.banned_until) > new Date()) return responder(400, { error_code: 'user_banned', msg: 'User is banned' });
        await sql('update auth.users set last_sign_in_at = now() where id = $1', [u.id]);
        return responder(200, emitir(u.id, u.email, 'aal1'));
      }
      if (tipo === 'refresh_token') {
        const r = estado.refresh.get(b.refresh_token);
        if (!r || estado.sessoesRevogadas.has(r.sessao)) return responder(400, { error_code: 'refresh_token_not_found', msg: 'Invalid Refresh Token' });
        const u = await sql('select banned_until from auth.users where id = $1', [r.uid]);
        if (!u.rows[0] || (u.rows[0].banned_until && new Date(u.rows[0].banned_until) > new Date())) {
          return responder(400, { error_code: 'user_banned', msg: 'User is banned' });
        }
        estado.refresh.delete(b.refresh_token);
        return responder(200, emitir(r.uid, r.email, r.aal, r.sessao));
      }
      return responder(400, { msg: 'grant_type' });
    }
    if (p === '/logout' && m === 'POST') {
      if (!claims) return responder(401, { msg: 'no session' });
      if (url.searchParams.get('scope') === 'global') {
        for (const [, r] of estado.refresh) if (r.uid === claims.sub) estado.sessoesRevogadas.add(r.sessao);
      }
      estado.sessoesRevogadas.add(claims.session_id);
      return responder(204);
    }
    if (p === '/user' && m === 'GET') {
      if (!claims) return responder(401, { msg: 'no session' });
      return responder(200, { id: claims.sub, email: claims.email, factors: estado.fatores.get(claims.sub) || [] });
    }
    if (p === '/user' && m === 'PUT') {
      if (!claims) return responder(401, { msg: 'no session' });
      const b = json();
      if (b.password) {
        if (b.password === estado.senhas.get(claims.sub)) return responder(422, { error_code: 'same_password', msg: 'New password should be different' });
        estado.senhas.set(claims.sub, b.password);
      }
      return responder(200, { id: claims.sub });
    }
    let f;
    if (p === '/factors' && m === 'POST') {
      if (!claims) return responder(401, {});
      const id = randomUUID();
      const lista = estado.fatores.get(claims.sub) || [];
      lista.push({ id, factor_type: 'totp', status: 'unverified' });
      estado.fatores.set(claims.sub, lista);
      return responder(200, {
        id,
        type: 'totp',
        totp: { qr_code: 'data:image/svg+xml;utf-8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 4 4"><rect width="4" height="4" fill="#fff"/><path d="M1 1h1v1H1z"/></svg>', secret: 'JBSWY3DPEHPK3PXP' },
      });
    }
    if ((f = p.match(/^\/factors\/([^/]+)\/challenge$/)) && m === 'POST') {
      const d = randomUUID();
      estado.desafios.set(d, f[1]);
      return responder(200, { id: d });
    }
    if ((f = p.match(/^\/factors\/([^/]+)\/verify$/)) && m === 'POST') {
      const b = json();
      const fator = (estado.fatores.get(claims?.sub) || []).find((x) => x.id === f[1]);
      if (!fator || estado.desafios.get(b.challenge_id) !== f[1]) return responder(404, { msg: 'factor' });
      if (b.code !== CODIGO_TOTP_VALIDO) return responder(422, { error_code: 'mfa_verification_failed', msg: 'Invalid TOTP code' });
      fator.status = 'verified';
      return responder(200, emitir(claims.sub, claims.email, 'aal2', claims.session_id));
    }
    if ((f = p.match(/^\/factors\/([^/]+)$/)) && m === 'DELETE') {
      const lista = estado.fatores.get(claims?.sub) || [];
      estado.fatores.set(claims.sub, lista.filter((x) => x.id !== f[1]));
      return responder(200, { id: f[1] });
    }

    // Admin API: só com a chave secreta.
    if (p.startsWith('/admin/')) {
      if (apikey !== CHAVES.secreta) return responder(401, { msg: 'admin requer chave secreta' });
      if (p === '/admin/users' && m === 'POST') {
        const b = json();
        if (await usuarioPorEmail(b.email || '')) return responder(422, { error_code: 'email_exists', msg: 'A user with this email address has already been registered' });
        const id = randomUUID();
        await sql('insert into auth.users (id, email) values ($1, $2)', [id, b.email]);
        estado.senhas.set(id, b.password);
        estado.fatores.set(id, []);
        return responder(200, { id, email: b.email });
      }
      if ((f = p.match(/^\/admin\/users\/([0-9a-f-]{36})$/))) {
        const id = f[1];
        const existe = await sql('select 1 from auth.users where id = $1', [id]);
        if (!existe.rowCount) return responder(404, { error_code: 'user_not_found', msg: 'User not found' });
        if (m === 'PUT') {
          const b = json();
          if (b.password) estado.senhas.set(id, b.password);
          if (b.ban_duration === 'none') await sql('update auth.users set banned_until = null where id = $1', [id]);
          else if (b.ban_duration) await sql(`update auth.users set banned_until = now() + interval '100 years' where id = $1`, [id]);
          if (b.ban_duration && b.ban_duration !== 'none') {
            for (const [, r] of estado.refresh) if (r.uid === id) estado.sessoesRevogadas.add(r.sessao);
          }
          return responder(200, { id });
        }
        if (m === 'DELETE') {
          await sql('delete from auth.users where id = $1', [id]);
          return responder(200, {});
        }
      }
    }
    return responder(404, { msg: `auth ${m} ${p}` });
  }

  // ------------------------------------------------------------------ PostgREST (subconjunto)
  function papelDa(claims, apikey) {
    if (claims) return { papel: 'authenticated', claims };
    if (apikey === CHAVES.secreta) return { papel: 'service_role', claims: { role: 'service_role' } };
    return { papel: 'anon', claims: { role: 'anon' } };
  }

  function filtros(url, params) {
    const where = [];
    for (const [k, v] of url.searchParams) {
      if (['select', 'order', 'limit', 'offset', 'on_conflict', 'columns'].includes(k)) continue;
      const col = ident(k);
      const m = v.match(/^(not\.)?(eq|neq|gt|gte|lt|lte|like|ilike|in|is)\.(.*)$/s);
      if (!m) throw erroHttp(400, 'PGRST100', `filtro inválido ${k}=${v}`);
      const [, neg, op, valor] = m;
      let expr;
      if (op === 'in') {
        const itens = valor.replace(/^\(|\)$/g, '').split(',').filter(Boolean).map((x) => x.replace(/^"|"$/g, ''));
        params.push(itens);
        expr = `${col}::text = any($${params.length}::text[])`;
      } else if (op === 'is') {
        if (!['null', 'true', 'false'].includes(valor)) throw erroHttp(400, 'PGRST100', 'is inválido');
        expr = `${col} is ${valor}`;
      } else {
        const ops = { eq: '=', neq: '<>', gt: '>', gte: '>=', lt: '<', lte: '<=', like: 'like', ilike: 'ilike' };
        params.push(op === 'like' || op === 'ilike' ? valor.replace(/\*/g, '%') : valor);
        expr = `${col} ${ops[op]} $${params.length}`;
      }
      where.push(neg ? `not (${expr})` : expr);
    }
    return where.length ? ` where ${where.join(' and ')}` : '';
  }

  function colunasSelect(url) {
    const s = url.searchParams.get('select');
    if (!s || s === '*') return '*';
    return s
      .split(',')
      .map((c) => ident(c.trim()))
      .join(', ');
  }

  function ordem(url) {
    const o = url.searchParams.get('order');
    if (!o) return '';
    return (
      ' order by ' +
      o
        .split(',')
        .map((parte) => {
          const [c, dir, nulos] = parte.split('.');
          return `${ident(c)} ${dir === 'desc' ? 'desc' : 'asc'}${nulos === 'nullslast' ? ' nulls last' : nulos === 'nullsfirst' ? ' nulls first' : ''}`;
        })
        .join(', ')
    );
  }

  function limite(url) {
    let s = '';
    const l = url.searchParams.get('limit');
    const off = url.searchParams.get('offset');
    if (l) s += ` limit ${Math.min(1000, parseInt(l, 10) || 0)}`;
    if (off) s += ` offset ${parseInt(off, 10) || 0}`;
    return s;
  }

  async function tiposDasColunas(c, tabela) {
    const r = await c.query(
      `select attname, format_type(atttypid, atttypmod) as tipo from pg_attribute
       where attrelid = ('public.' || quote_ident($1))::regclass and attnum > 0 and not attisdropped`,
      [tabela]
    );
    return new Map(r.rows.map((x) => [x.attname, x.tipo]));
  }

  async function rest(url, req, json, claims, apikey, responder) {
    const caminho = url.pathname.slice('/rest/v1/'.length);
    const { papel, claims: cl } = papelDa(claims, apikey);
    const umObjeto = (req.headers.accept || '').includes('vnd.pgrst.object');
    const preferencia = req.headers.prefer || '';
    const devolver = preferencia.includes('return=representation');

    if (caminho.startsWith('rpc/')) {
      const funcao = caminho.slice(4);
      ident(funcao);
      const args = req.method === 'GET' ? Object.fromEntries(url.searchParams) : json();
      const r = await comoPapel(papel, cl, async (c) => {
        const info = await c.query(
          `select p.proretset, p.prorettype::regtype::text as ret, t.typtype,
                  coalesce(p.proargnames, '{}') as nomes,
                  coalesce(array(select format_type(x, null) from unnest(p.proargtypes::oid[]) x), '{}') as tipos,
                  p.pronargs
             from pg_proc p join pg_namespace n on n.oid = p.pronamespace join pg_type t on t.oid = p.prorettype
            where n.nspname = 'public' and p.proname = $1`,
          [funcao]
        );
        if (!info.rowCount) throw erroHttp(404, 'PGRST202', `função ${funcao} não encontrada`);
        const f = info.rows[0];
        const params = [];
        const partes = [];
        f.nomes.slice(0, f.pronargs).forEach((nome, i) => {
          if (!(nome in args)) return;
          let v = args[nome];
          const tipo = f.tipos[i];
          if (tipo === 'json' || tipo === 'jsonb') v = JSON.stringify(v);
          else if (v !== null && typeof v === 'object' && !Array.isArray(v)) v = JSON.stringify(v);
          params.push(v);
          partes.push(`${ident(nome)} => $${params.length}::${tipo}`);
        });
        const chamada = `public.${ident(funcao)}(${partes.join(', ')})`;
        if (f.ret === 'void') {
          await c.query(`select ${chamada}`, params);
          return { valor: null };
        }
        if (f.proretset || f.typtype === 'c') {
          const q = await c.query(`select * from ${chamada}`, params);
          return { valor: f.proretset ? q.rows : q.rows[0] ?? null };
        }
        const q = await c.query(`select ${chamada} as v`, params);
        return { valor: q.rows[0]?.v ?? null };
      });
      if (r.valor === null) return responder(200, null);
      return responder(200, r.valor);
    }

    const tabela = caminho;
    ident(tabela);
    if (req.method === 'GET') {
      const params = [];
      const q = `select ${colunasSelect(url)} from public.${ident(tabela)}${filtros(url, params)}${ordem(url)}${limite(url)}`;
      const linhas = await comoPapel(papel, cl, async (c) => (await c.query(q, params)).rows);
      if (umObjeto) {
        if (linhas.length !== 1) return responder(406, { code: 'PGRST116', message: `JSON object requested, ${linhas.length} rows` });
        return responder(200, linhas[0]);
      }
      return responder(200, linhas);
    }
    if (req.method === 'POST') {
      const corpo = json();
      const lista = Array.isArray(corpo) ? corpo : [corpo];
      const linhas = await comoPapel(papel, cl, async (c) => {
        const tipos = await tiposDasColunas(c, tabela);
        const saida = [];
        for (const item of lista) {
          const cols = Object.keys(item);
          cols.forEach((k) => {
            if (!tipos.has(k)) throw erroHttp(400, 'PGRST204', `coluna ${k} não existe`);
          });
          const params = cols.map((k) => (item[k] !== null && typeof item[k] === 'object' && !Array.isArray(item[k]) ? JSON.stringify(item[k]) : item[k]));
          const q = cols.length
            ? `insert into public.${ident(tabela)} (${cols.map(ident).join(', ')}) values (${cols.map((k, i) => `$${i + 1}::${tipos.get(k)}`).join(', ')}) returning *`
            : `insert into public.${ident(tabela)} default values returning *`;
          saida.push(...(await c.query(q, params)).rows);
        }
        return saida;
      });
      if (!devolver) return responder(201, undefined);
      return responder(201, umObjeto ? linhas[0] : linhas);
    }
    if (req.method === 'PATCH') {
      const item = json();
      const linhas = await comoPapel(papel, cl, async (c) => {
        const tipos = await tiposDasColunas(c, tabela);
        const cols = Object.keys(item);
        if (!cols.length) throw erroHttp(400, 'PGRST100', 'nada para alterar');
        cols.forEach((k) => {
          if (!tipos.has(k)) throw erroHttp(400, 'PGRST204', `coluna ${k} não existe`);
        });
        const params = cols.map((k) => (item[k] !== null && typeof item[k] === 'object' && !Array.isArray(item[k]) ? JSON.stringify(item[k]) : item[k]));
        const sets = cols.map((k, i) => `${ident(k)} = $${i + 1}::${tipos.get(k)}`).join(', ');
        const q = `update public.${ident(tabela)} set ${sets}${filtros(url, params)} returning *`;
        return (await c.query(q, params)).rows;
      });
      if (!devolver) return responder(204);
      return responder(200, umObjeto ? linhas[0] ?? null : linhas);
    }
    if (req.method === 'DELETE') {
      const params = [];
      const where = filtros(url, params);
      if (!where) throw erroHttp(400, 'PGRST100', 'DELETE sem filtro');
      const linhas = await comoPapel(papel, cl, async (c) => (await c.query(`delete from public.${ident(tabela)}${where} returning *`, params)).rows);
      if (!devolver) return responder(204);
      return responder(200, linhas);
    }
    return responder(405, {});
  }

  // ------------------------------------------------------------------ Storage (subconjunto)
  async function storage(url, req, corpo, claims, apikey, responder) {
    const { papel, claims: cl } = papelDa(claims, apikey);
    const m = url.pathname.match(/^\/storage\/v1\/object\/(?:authenticated\/)?([a-z0-9_-]+)\/(.+)$/);
    if (!m) return responder(404, { message: 'storage' });
    const [, bucket, nome] = m;
    const nomeDec = decodeURIComponent(nome);
    const chave = `${bucket}/${nomeDec}`;
    try {
      if (req.method === 'POST' || req.method === 'PUT') {
        const tipo = req.headers['content-type'] || 'application/octet-stream';
        await comoPapel(papel, cl, async (c) => {
          const b = (await c.query('select file_size_limit, allowed_mime_types from storage.buckets where id = $1', [bucket])).rows[0];
          if (!b) throw erroHttp(404, 'Bucket not found', 'Bucket not found');
          if (b.file_size_limit && corpo.length > Number(b.file_size_limit)) throw erroHttp(413, 'EntityTooLarge', 'The object exceeded the maximum allowed size');
          if (b.allowed_mime_types && !b.allowed_mime_types.includes(tipo)) throw erroHttp(415, 'InvalidMimeType', 'mime type not supported');
          const upsert = req.headers['x-upsert'] === 'true';
          if (upsert) {
            await c.query(
              `insert into storage.objects (bucket_id, name, metadata) values ($1, $2, $3)
               on conflict (bucket_id, name) do update set metadata = excluded.metadata, updated_at = now()`,
              [bucket, nomeDec, { mimetype: tipo, size: corpo.length }]
            );
          } else {
            await c.query('insert into storage.objects (bucket_id, name, metadata) values ($1, $2, $3)', [bucket, nomeDec, { mimetype: tipo, size: corpo.length }]);
          }
        });
        estado.arquivos.set(chave, { bytes: corpo, tipo });
        return responder(200, { Key: chave });
      }
      if (req.method === 'GET') {
        const visivel = await comoPapel(papel, cl, async (c) => (await c.query('select 1 from storage.objects where bucket_id = $1 and name = $2', [bucket, nomeDec])).rowCount);
        const arq = estado.arquivos.get(chave);
        if (!visivel || !arq) return responder(400, { statusCode: '404', error: 'not_found', message: 'Object not found' });
        return responder(200, arq.bytes, { 'content-type': arq.tipo });
      }
      if (req.method === 'DELETE') {
        const n = await comoPapel(papel, cl, async (c) => (await c.query('delete from storage.objects where bucket_id = $1 and name = $2', [bucket, nomeDec])).rowCount);
        if (!n) return responder(400, { statusCode: '404', error: 'not_found', message: 'Object not found' });
        estado.arquivos.delete(chave);
        return responder(200, [{ name: nomeDec }]);
      }
    } catch (e) {
      if (e.http) return responder(e.http, { statusCode: String(e.http), error: e.code, message: e.message });
      if (e.code === '42501') return responder(403, { statusCode: '403', error: 'Unauthorized', message: 'new row violates row-level security policy' });
      if (e.code === '23505') return responder(409, { statusCode: '409', error: 'Duplicate', message: 'The resource already exists' });
      throw e;
    }
    return responder(405, {});
  }

  await new Promise((ok) => servidor.listen(porta, '127.0.0.1', ok));
  const endereco = `http://127.0.0.1:${servidor.address().port}`;

  // Limpa todos os dados entre testes (como dono do banco, fora da RLS).
  async function limpar() {
    const t = await sql(`select string_agg(format('%I.%I', schemaname, tablename), ', ') as l from pg_tables where schemaname = 'public'`);
    await sql(`truncate ${t.rows[0].l} restart identity cascade`);
    await sql('truncate storage.objects');
    await sql('delete from auth.users');
    estado.senhas.clear();
    estado.fatores.clear();
    estado.refresh.clear();
    estado.sessoesRevogadas.clear();
    estado.arquivos.clear();
    estado.chamadas.length = 0;
  }

  return {
    url: endereco,
    estado,
    sql,
    comoPapel,
    criarUsuario,
    tokenPara,
    limpar,
    env: (extra = {}) => ({
      SUPABASE_URL: endereco,
      SUPABASE_CHAVE_PUBLICAVEL: CHAVES.publicavel,
      SUPABASE_CHAVE_SECRETA: CHAVES.secreta,
      SESSAO_CHAVE: Buffer.alloc(32, 9).toString('base64'),
      ...extra,
    }),
    fechar: async () => {
      await new Promise((ok) => servidor.close(ok));
      await pool.end();
    },
  };
}

// Execução direta (e2e): node tests/suporte/supabase-local.mjs  → porta 54321
if (import.meta.url === `file://${process.argv[1]}`) {
  const s = await criarSupabaseLocal({ porta: Number(process.env.PORTA || 54321) });
  console.log(`supabase-local em ${s.url}`);
  if (process.env.SEMEAR) {
    const { semear } = await import(process.env.SEMEAR);
    await semear(s);
    console.log('dados de teste criados');
  }
}
