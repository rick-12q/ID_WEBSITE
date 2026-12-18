// Ambiente dos testes de integração: Supabase local sobre Postgres real + camada /api.
import { afterAll, beforeAll, beforeEach } from 'vitest';
import { COOKIE_SESSAO } from '../../servidor/http.js';
import { portao } from '../../servidor/middleware.js';
import { despachar } from '../../servidor/roteador.js';
import { CODIGO_TOTP_VALIDO, criarSupabaseLocal } from '../suporte/supabase-local.mjs';

export const ORIGEM = 'https://painel.teste';
export const SENHAS = { admin: 'Senha-da-Duda-2026', admin2: 'Senha-da-Isa-2026', clienteA: 'Senha-Cliente-A-26', clienteB: 'Senha-Cliente-B-26' };

export function usarAmbiente() {
  const ctx = { sb: null, env: null, ids: {} };

  beforeAll(async () => {
    ctx.sb = await criarSupabaseLocal();
    ctx.env = ctx.sb.env();
  });
  afterAll(async () => {
    await ctx.sb?.fechar();
  });
  beforeEach(async () => {
    const sb = ctx.sb;
    await sb.limpar();
    const cli = await sb.sql(
      `insert into public.clientes (nome_empresa, contato_email) values ('Empresa A', 'a@empresa.test'), ('Empresa B', 'b@empresa.test') returning id, nome_empresa`
    );
    const [a, b] = cli.rows;
    ctx.ids.clienteA = a.id;
    ctx.ids.clienteB = b.id;
    ctx.ids.admin = await sb.criarUsuario({ email: 'duda@id.test', senha: SENHAS.admin, papel: 'admin', nome: 'Duda', comFator: true });
    ctx.ids.admin2 = await sb.criarUsuario({ email: 'isa@id.test', senha: SENHAS.admin2, papel: 'admin', nome: 'Isa', comFator: false });
    ctx.ids.usuarioA = await sb.criarUsuario({ email: 'a@empresa.test', senha: SENHAS.clienteA, papel: 'cliente', nome: 'Ana', clienteId: a.id });
    ctx.ids.usuarioB = await sb.criarUsuario({ email: 'b@empresa.test', senha: SENHAS.clienteB, papel: 'cliente', nome: 'Bruno', clienteId: b.id });
  });

  async function chamar(metodo, caminho, { sessao, corpo, arquivo, tipo, csrf, origem = ORIGEM, cabecalhos = {} } = {}) {
    const h = new Headers({ 'cf-connecting-ip': '203.0.113.7', ...cabecalhos });
    if (metodo !== 'GET') {
      if (origem) h.set('origin', origem);
      h.set('sec-fetch-site', 'same-origin');
      h.set('content-type', arquivo ? tipo || 'application/octet-stream' : 'application/json');
    }
    if (sessao) h.set('cookie', sessao.cookie);
    const token = csrf ?? sessao?.csrf;
    if (token) h.set('x-csrf-token', token);
    const request = new Request(`${ORIGEM}${caminho}`, {
      method: metodo,
      headers: h,
      body: metodo === 'GET' ? undefined : arquivo ? arquivo : typeof corpo === 'string' ? corpo : JSON.stringify(corpo ?? {}),
    });
    const context = { request, env: ctx.env, data: {}, next: async () => despachar(context) };
    const r = await portao(context);
    const ct = r.headers.get('content-type') || '';
    let dados;
    if (ct.includes('json')) {
      const t = await r.text();
      dados = t ? JSON.parse(t) : null;
    } else dados = new Uint8Array(await r.arrayBuffer());
    // Mantém a sessão atualizada se a resposta renovou o cookie.
    const novo = r.headers.get('set-cookie')?.match(new RegExp(`${COOKIE_SESSAO}=([^;]*)`))?.[1];
    if (sessao && novo) sessao.cookie = `${COOKIE_SESSAO}=${novo}`;
    if (sessao && dados?.csrf) sessao.csrf = dados.csrf;
    return { status: r.status, dados, cabecalhos: r.headers };
  }

  async function entrar(email, senha, { mfa = false } = {}) {
    const r = await chamar('POST', '/api/login', { corpo: { email, senha } });
    if (r.status !== 200) throw new Error(`login falhou ${r.status} ${JSON.stringify(r.dados)}`);
    const cookie = r.cabecalhos.get('set-cookie').match(new RegExp(`${COOKIE_SESSAO}=([^;]*)`))[1];
    const sessao = { cookie: `${COOKIE_SESSAO}=${cookie}`, csrf: r.dados.csrf, situacao: r.dados };
    if (mfa) {
      const v = await chamar('POST', '/api/mfa/verificar', { sessao, corpo: { codigo: CODIGO_TOTP_VALIDO } });
      if (v.status !== 200) throw new Error(`mfa falhou ${v.status} ${JSON.stringify(v.dados)}`);
    }
    return sessao;
  }

  const comoAdmin = () => entrar('duda@id.test', SENHAS.admin, { mfa: true });
  const comoAdminSemMfa = () => entrar('duda@id.test', SENHAS.admin);
  const comoClienteA = () => entrar('a@empresa.test', SENHAS.clienteA);
  const comoClienteB = () => entrar('b@empresa.test', SENHAS.clienteB);

  return Object.assign(ctx, { chamar, entrar, comoAdmin, comoAdminSemMfa, comoClienteA, comoClienteB });
}
