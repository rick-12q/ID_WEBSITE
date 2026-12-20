import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { abrir, selar } from '../../servidor/cripto.js';
import { COOKIE_SESSAO } from '../../servidor/http.js';
import { portao } from '../../servidor/middleware.js';
import * as rotas from '../../servidor/rotas.js';
import { problemaNaSenha } from '../../servidor/senha.js';
import { exigirAdmin } from '../../servidor/autorizacao.js';
import { despachar } from '../../servidor/roteador.js';
import { criarSupabaseFalso, ENV } from './supabase-falso.js';

const ORIGEM = 'https://painel-id.pages.dev';
const ROTAS = {
  'POST /api/login': rotas.login,
  'GET /api/sessao': rotas.sessaoAtual,
  'POST /api/logout': rotas.logout,
  'POST /api/senha': rotas.senha,
  'POST /api/mfa/cadastrar': rotas.mfaCadastrar,
  'POST /api/mfa/verificar': rotas.mfaVerificar,
  'GET /api/uso': rotas.uso,
};

let sb;
beforeEach(() => {
  sb = criarSupabaseFalso(vi.fn);
  vi.stubGlobal('fetch', sb.fetchFalso);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

// Simula o Cloudflare Pages: middleware + rota, com o mesmo objeto context.
async function chamar(metodo, caminho, { corpo, cookie, csrf, cabecalhos = {}, env = ENV, rota: rotaExtra } = {}) {
  const h = new Headers({ 'cf-connecting-ip': '203.0.113.7', ...cabecalhos });
  if (metodo === 'POST') {
    if (!('origin' in cabecalhos)) h.set('origin', ORIGEM);
    if (!('sec-fetch-site' in cabecalhos)) h.set('sec-fetch-site', 'same-origin');
    if (!('content-type' in cabecalhos)) h.set('content-type', 'application/json');
  }
  if (cookie) h.set('cookie', cookie);
  if (csrf) h.set('x-csrf-token', csrf);
  for (const [k, v] of Object.entries(cabecalhos)) if (v === null) h.delete(k);
  const request = new Request(`${ORIGEM}${caminho}`, {
    method: metodo,
    headers: h,
    body: metodo === 'POST' ? (typeof corpo === 'string' ? corpo : JSON.stringify(corpo ?? {})) : undefined,
  });
  const rota = rotaExtra || ROTAS[`${metodo} ${caminho}`] || despachar;
  const context = { request, env, data: {}, next: async () => rota(context) };
  const r = await portao(context);
  const texto = await r.text();
  return { status: r.status, corpo: texto ? JSON.parse(texto) : null, cabecalhos: r.headers, setCookie: r.headers.get('set-cookie') };
}

const valorCookie = (setCookie) => setCookie?.match(new RegExp(`${COOKIE_SESSAO}=([^;]*)`))?.[1];
async function entrar(email = 'cliente@teste.local', senha = 'senha-temporaria-1') {
  const r = await chamar('POST', '/api/login', { corpo: { email, senha } });
  return { ...r, cookie: `${COOKIE_SESSAO}=${valorCookie(r.setCookie)}` };
}

describe('cookie de sessão', () => {
  it('login cria cookie __Host- HttpOnly, Secure e SameSite=Strict, sem token no corpo', async () => {
    const r = await entrar();
    expect(r.status).toBe(200);
    expect(r.setCookie).toMatch(/^__Host-id_sessao=v1\./);
    expect(r.setCookie).toContain('HttpOnly');
    expect(r.setCookie).toContain('Secure');
    expect(r.setCookie).toContain('SameSite=Strict');
    expect(r.setCookie).toContain('Path=/');
    expect(r.setCookie).not.toMatch(/Domain=/i);
    expect(JSON.stringify(r.corpo)).not.toMatch(/access_token|refresh_token|eyJ/);
    expect(r.corpo.proximo).toBe('trocar_senha');
    expect(r.corpo.csrf).toMatch(/^[A-Za-z0-9_-]{40,}$/);
  });

  it('o valor do cookie é cifrado (o token não aparece em texto)', async () => {
    const r = await entrar();
    const v = valorCookie(r.setCookie);
    expect(v).not.toContain('eyJ');
    expect(v).not.toContain('rt-');
    const aberto = await abrir(v, ENV.SESSAO_CHAVE, COOKIE_SESSAO);
    expect(aberto.uid).toBe('u-cliente');
  });

  it('cookie adulterado é recusado e apagado', async () => {
    const r = await entrar();
    const v = valorCookie(r.setCookie);
    const adulterado = v.slice(0, -4) + (v.endsWith('AAAA') ? 'BBBB' : 'AAAA');
    const s = await chamar('GET', '/api/sessao', { cookie: `${COOKIE_SESSAO}=${adulterado}` });
    expect(s.status).toBe(401);
    expect(s.setCookie).toContain('Max-Age=0');
  });

  it('cifra amarrada ao nome do cookie (não pode ser reaproveitada em outro cookie)', async () => {
    const selado = await selar({ a: 1 }, ENV.SESSAO_CHAVE, 'outro_cookie');
    expect(await abrir(selado, ENV.SESSAO_CHAVE, COOKIE_SESSAO)).toBeNull();
    expect(await abrir(selado, ENV.SESSAO_CHAVE, 'outro_cookie')).toEqual({ a: 1 });
  });

  it('renova o token vencido sem a pessoa perceber', async () => {
    sb.estado.expiraEm = 30; // vence em 30 s, dentro da janela de renovação
    const r = await entrar();
    const s = await chamar('GET', '/api/sessao', { cookie: r.cookie });
    expect(s.status).toBe(200);
    expect(sb.estado.chamadas.some((c) => c.url.includes('grant_type=refresh_token'))).toBe(true);
    expect(s.setCookie).toMatch(/^__Host-id_sessao=v1\./);
  });

  it('encerra a sessão depois de 4 horas sem uso', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2027-01-10T10:00:00Z'));
    sb.estado.expiraEm = 60 * 60 * 24;
    const r = await entrar();
    vi.setSystemTime(new Date('2027-01-10T14:01:00Z'));
    const s = await chamar('GET', '/api/sessao', { cookie: r.cookie });
    expect(s.status).toBe(401);
    expect(s.setCookie).toContain('Max-Age=0');
  });
});

describe('origem e CSRF', () => {
  it('POST sem Origin é recusado', async () => {
    const r = await chamar('POST', '/api/login', { corpo: {}, cabecalhos: { origin: null } });
    expect(r.status).toBe(403);
  });
  it('POST de outro site é recusado', async () => {
    const r = await chamar('POST', '/api/login', { corpo: {}, cabecalhos: { origin: 'https://atacante.example' } });
    expect(r.status).toBe(403);
  });
  it('Sec-Fetch-Site cross-site é recusado mesmo com Origin certo', async () => {
    const r = await chamar('POST', '/api/login', { corpo: {}, cabecalhos: { 'sec-fetch-site': 'cross-site' } });
    expect(r.status).toBe(403);
  });
  it('POST com sessão mas sem token CSRF é recusado', async () => {
    const r = await entrar();
    const s = await chamar('POST', '/api/logout', { cookie: r.cookie });
    expect(s.status).toBe(403);
    expect(s.corpo.erro).toBe('csrf');
  });
  it('POST com token CSRF errado é recusado', async () => {
    const r = await entrar();
    const s = await chamar('POST', '/api/logout', { cookie: r.cookie, csrf: 'x'.repeat(43) });
    expect(s.status).toBe(403);
  });
  it('logout com CSRF certo revoga no Supabase e apaga o cookie', async () => {
    const r = await entrar();
    const s = await chamar('POST', '/api/logout', { cookie: r.cookie, csrf: r.corpo.csrf, corpo: { todos: true } });
    expect(s.status).toBe(200);
    expect(s.setCookie).toContain('Max-Age=0');
    expect(sb.estado.chamadas.some((c) => c.caminho === '/auth/v1/logout' && c.url.includes('scope=global'))).toBe(true);
  });
  it('corpo que não é JSON é recusado', async () => {
    const r = await chamar('POST', '/api/login', { corpo: 'email=a', cabecalhos: { 'content-type': 'application/x-www-form-urlencoded' } });
    expect(r.status).toBe(400);
  });
  it('corpo grande demais é recusado', async () => {
    const r = await chamar('POST', '/api/login', { corpo: { email: 'a@b.co', senha: 'x'.repeat(20000) } });
    expect(r.status).toBe(400);
  });
  it('método fora de GET/POST é recusado', async () => {
    const r = await chamar('PUT', '/api/sessao');
    expect(r.status).toBe(405);
  });
  it('sem configuração, responde 503 sem tentar nada', async () => {
    const r = await chamar('GET', '/api/sessao', { env: { ...ENV, SESSAO_CHAVE: '' } });
    expect(r.status).toBe(503);
    expect(sb.fetchFalso).not.toHaveBeenCalled();
  });
  it('respostas nunca vão para cache', async () => {
    const r = await chamar('GET', '/api/sessao');
    expect(r.cabecalhos.get('cache-control')).toBe('no-store');
  });
  it('rota desconhecida responde 404 em JSON', async () => {
    const r = await chamar('GET', '/api/qualquer');
    expect(r.status).toBe(404);
    expect(r.corpo.erro).toBe('nao_encontrado');
  });
});

describe('IP real e separação de chaves', () => {
  it('envia Sb-Forwarded-For com o CF-Connecting-IP, ignorando X-Forwarded-For forjado', async () => {
    await chamar('POST', '/api/login', {
      corpo: { email: 'cliente@teste.local', senha: 'senha-temporaria-1' },
      cabecalhos: { 'x-forwarded-for': '6.6.6.6' },
    });
    const auth = sb.estado.chamadas.find((c) => c.caminho === '/auth/v1/token');
    expect(auth.cabecalhos['sb-forwarded-for']).toBe('203.0.113.7');
    expect(auth.cabecalhos.apikey).toBe(ENV.SUPABASE_CHAVE_SECRETA);
  });
  it('consultas de dados usam a chave publicável + token do usuário (RLS vale)', async () => {
    await entrar();
    const dados = sb.estado.chamadas.filter((c) => c.caminho === '/rest/v1/perfis' && c.metodo === 'GET');
    expect(dados.length).toBeGreaterThan(0);
    for (const c of dados) {
      expect(c.cabecalhos.apikey).toBe(ENV.SUPABASE_CHAVE_PUBLICAVEL);
      expect(c.cabecalhos.authorization).toMatch(/^Bearer eyJ/);
    }
  });
});

describe('login e espera progressiva', () => {
  const errar = () => chamar('POST', '/api/login', { corpo: { email: 'cliente@teste.local', senha: 'errada-errada' } });

  it('senha errada: mensagem genérica, sem revelar se a conta existe', async () => {
    const a = await errar();
    const b = await chamar('POST', '/api/login', { corpo: { email: 'naoexiste@teste.local', senha: 'qualquer-coisa' } });
    expect(a.status).toBe(401);
    expect(b.status).toBe(401);
    expect(a.corpo.mensagem).toBe(b.corpo.mensagem);
  });
  it('conta sem perfil recebe a mesma resposta de senha errada', async () => {
    const r = await chamar('POST', '/api/login', { corpo: { email: 'semperfil@teste.local', senha: 'senha-sem-perfil' } });
    expect(r.status).toBe(401);
    expect(r.corpo.erro).toBe('credenciais');
    expect(r.setCookie).toBeNull();
  });
  it('3ª falha pede Turnstile; sem ele, a 4ª é barrada', async () => {
    await errar();
    await errar();
    const terceira = await errar();
    expect(terceira.corpo.exige_turnstile).toBe(true);
    expect(terceira.corpo.chave_turnstile).toBe('0x4AAAAAAAteste');
    const quarta = await errar();
    expect(quarta.status).toBe(403);
    expect(quarta.corpo.erro).toBe('turnstile');
  });
  it('com Turnstile válido continua; a partir da 5ª falha há espera, nunca bloqueio permanente', async () => {
    const comTurnstile = () => chamar('POST', '/api/login', { corpo: { email: 'cliente@teste.local', senha: 'errada-errada', turnstile: 'token-turnstile-valido' } });
    for (let i = 0; i < 3; i++) await errar();
    await comTurnstile();
    await comTurnstile();
    const r = await comTurnstile();
    expect(r.status).toBe(429);
    expect(r.corpo.espera).toBe(60);
  });
  it('Turnstile inválido é recusado', async () => {
    for (let i = 0; i < 3; i++) await errar();
    sb.estado.turnstileOk = false;
    const r = await chamar('POST', '/api/login', { corpo: { email: 'cliente@teste.local', senha: 'senha-temporaria-1', turnstile: 'token-falso-qualquer' } });
    expect(r.status).toBe(403);
  });
  for (const [nome, faltando] of [['segredo', { TURNSTILE_SEGREDO: '' }], ['chave pública', { TURNSTILE_SITE_KEY: '' }]]) {
    it(`Turnstile sem ${nome} configurado não trava o login: só vale a espera progressiva`, async () => {
      const env = { ...ENV, ...faltando };
      for (let i = 0; i < 3; i++) {
        const r = await chamar('POST', '/api/login', { corpo: { email: 'cliente@teste.local', senha: 'errada-errada' }, env });
        expect(r.corpo.exige_turnstile).toBe(false);
      }
      const certa = await chamar('POST', '/api/login', { corpo: { email: 'cliente@teste.local', senha: 'senha-temporaria-1' }, env });
      expect(certa.status).toBe(200);
      // Um token forjado também não faz diferença: sem configuração, o Turnstile nem é consultado.
      for (let i = 0; i < 5; i++) await chamar('POST', '/api/login', { corpo: { email: 'cliente@teste.local', senha: 'errada-errada', turnstile: 'x'.repeat(20) }, env });
      const espera = await chamar('POST', '/api/login', { corpo: { email: 'cliente@teste.local', senha: 'senha-temporaria-1' }, env });
      expect(espera.status).toBe(429);
    });
  }
  it('o e-mail não é enviado ao banco de tentativas, só o hash', async () => {
    await errar();
    const reg = sb.estado.chamadas.find((c) => c.caminho === '/rest/v1/rpc/registrar_login');
    expect(reg.corpo.p_conta).toMatch(/^[0-9a-f]{64}$/);
    expect(JSON.stringify(reg.corpo)).not.toContain('cliente@');
  });
});

describe('MFA sob demanda das administradoras', () => {
  // Rota de teste protegida por exigirAdmin (as rotas reais de admin usam a mesma função).
  const rotaAdmin = async (context) => {
    const { resposta } = await exigirAdmin(context);
    return resposta || new Response(JSON.stringify({ ok: true }), { status: 200 });
  };

  it('admin entra sem MFA (aal1) e chega ao painel', async () => {
    const r = await entrar('admin@teste.local', 'senha-admin-forte');
    expect(r.status).toBe(200);
    expect(r.corpo.proximo).toBe('pronto');
    expect(r.corpo.aal).toBe('aal1');
  });
  it('operação administrativa funciona sem MFA (retirado em 18/12/2026)', async () => {
    const r = await entrar('admin@teste.local', 'senha-admin-forte');
    const s = await chamar('GET', '/api/admin-teste', { cookie: r.cookie, rota: rotaAdmin });
    expect(s.status).toBe(200);
  });
  it('cadastro + código certo eleva a sessão para aal2 e libera a operação', async () => {
    const r = await entrar('admin@teste.local', 'senha-admin-forte');
    const cad = await chamar('POST', '/api/mfa/cadastrar', { cookie: r.cookie, csrf: r.corpo.csrf });
    expect(cad.status).toBe(200);
    expect(cad.corpo.qr_code).toMatch(/^data:image\/svg\+xml;charset=utf-8,%3Csvg/);
    expect(cad.corpo.qr_code).not.toContain('#');

    const errado = await chamar('POST', '/api/mfa/verificar', { cookie: r.cookie, csrf: r.corpo.csrf, corpo: { codigo: '000000', fator_id: cad.corpo.fator_id } });
    expect(errado.status).toBe(401);

    const certo = await chamar('POST', '/api/mfa/verificar', { cookie: r.cookie, csrf: r.corpo.csrf, corpo: { codigo: '123 456', fator_id: cad.corpo.fator_id } });
    expect(certo.status).toBe(200);
    expect(certo.corpo.aal).toBe('aal2');
    const cookie2 = `${COOKIE_SESSAO}=${valorCookie(certo.setCookie)}`;
    const s = await chamar('GET', '/api/sessao', { cookie: cookie2 });
    expect(s.corpo.aal).toBe('aal2');
    const op = await chamar('GET', '/api/admin-teste', { cookie: cookie2, rota: rotaAdmin });
    expect(op.status).toBe(200);
  });
  it('não cadastra um segundo autenticador quando já existe um verificado', async () => {
    sb.estado.usuarios['admin@teste.local'].fatores.push({ id: 'f-ok', factor_type: 'totp', status: 'verified' });
    const r = await entrar('admin@teste.local', 'senha-admin-forte');
    const cad = await chamar('POST', '/api/mfa/cadastrar', { cookie: r.cookie, csrf: r.corpo.csrf });
    expect(cad.status).toBe(409);
  });
  it('cliente não cadastra autenticador nem passa por rota de admin', async () => {
    sb.estado.usuarios['cliente@teste.local'].perfil.precisa_trocar_senha = false;
    const r = await entrar();
    const cad = await chamar('POST', '/api/mfa/cadastrar', { cookie: r.cookie, csrf: r.corpo.csrf });
    expect(cad.status).toBe(403);
    const s = await chamar('GET', '/api/admin-teste', { cookie: r.cookie, rota: rotaAdmin });
    expect(s.status).toBe(403);
    expect(s.corpo.erro).toBe('proibido');
  });
  it('cliente com senha temporária não acessa dados (etapa pendente)', async () => {
    const r = await entrar();
    const s = await chamar('GET', '/api/admin-teste', { cookie: r.cookie, rota: rotaAdmin });
    expect(s.corpo.erro).toBe('etapa_pendente');
  });
  it('não aceita fator_id de outra pessoa', async () => {
    const r = await entrar('admin@teste.local', 'senha-admin-forte');
    const s = await chamar('POST', '/api/mfa/verificar', { cookie: r.cookie, csrf: r.corpo.csrf, corpo: { codigo: '123456', fator_id: 'f-de-outra-pessoa' } });
    expect(s.status).toBe(409);
  });
});

describe('QR code do autenticador', () => {
  it('recodifica o SVG cru do Supabase', () => {
    const qr = rotas.normalizarQr('data:image/svg+xml;utf-8,<svg viewBox="0 0 1 1"><rect fill="#000"/></svg>');
    expect(decodeURIComponent(qr.split(',')[1])).toBe('<svg viewBox="0 0 1 1"><rect fill="#000"/></svg>');
  });
  it('recusa o que não for SVG', () => {
    expect(rotas.normalizarQr('data:text/html,<script>alert(1)</script>')).toBeNull();
    expect(rotas.normalizarQr('data:image/svg+xml,<img src=x>')).toBeNull();
    expect(rotas.normalizarQr('javascript:alert(1)')).toBeNull();
    expect(rotas.normalizarQr(null)).toBeNull();
  });
});

describe('troca de senha', () => {
  it('recusa senha fraca', async () => {
    const r = await entrar();
    const s = await chamar('POST', '/api/senha', { cookie: r.cookie, csrf: r.corpo.csrf, corpo: { atual: 'senha-temporaria-1', nova: '123' } });
    expect(s.status).toBe(400);
  });
  it('primeiro acesso (sessão recente) não pede a senha atual de novo', async () => {
    const r = await entrar();
    const s = await chamar('POST', '/api/senha', { cookie: r.cookie, csrf: r.corpo.csrf, corpo: { nova: 'uma-senha-bem-nova-2027' } });
    expect(s.status).toBe(200);
  });
  it('fora do primeiro acesso, exige a senha atual correta', async () => {
    sb.estado.usuarios['cliente@teste.local'].perfil.precisa_trocar_senha = false;
    const r = await entrar();
    const s = await chamar('POST', '/api/senha', { cookie: r.cookie, csrf: r.corpo.csrf, corpo: { atual: 'errada', nova: 'uma-senha-bem-nova-2027' } });
    expect(s.status).toBe(401);
  });
  it('troca, desmarca a troca obrigatória e derruba todas as sessões', async () => {
    const r = await entrar();
    const s = await chamar('POST', '/api/senha', { cookie: r.cookie, csrf: r.corpo.csrf, corpo: { atual: 'senha-temporaria-1', nova: 'uma-senha-bem-nova-2027' } });
    expect(s.status).toBe(200);
    expect(s.setCookie).toContain('Max-Age=0');
    expect(sb.estado.usuarios['cliente@teste.local'].perfil.precisa_trocar_senha).toBe(false);
    expect(sb.estado.usuarios['cliente@teste.local'].senha).toBe('uma-senha-bem-nova-2027');
    const depois = await entrar('cliente@teste.local', 'uma-senha-bem-nova-2027');
    expect(depois.corpo.proximo).toBe('pronto');
  });
  it('regras de senha', () => {
    expect(problemaNaSenha('curta')).toMatch(/10 caracteres/);
    expect(problemaNaSenha('aaaaaaaaaaaa')).toMatch(/repetido/);
    expect(problemaNaSenha('mariaid-2027!', 'mariaid@x.com')).toMatch(/e-mail/);
    expect(problemaNaSenha('uma frase longa e boa')).toBeNull();
  });
});

describe('cliente suspenso e consumo', () => {
  it('cliente suspenso não entra (mesma mensagem genérica)', async () => {
    sb.estado.clientesAtivos.clear();
    const r = await entrar();
    expect(r.status).toBe(401);
  });
  it('/api/uso informa o modo economia', async () => {
    sb.estado.modoEconomia = true;
    const r = await entrar();
    const u = await chamar('GET', '/api/uso', { cookie: r.cookie });
    expect(u.corpo.modo_economia).toBe(true);
  });
});
