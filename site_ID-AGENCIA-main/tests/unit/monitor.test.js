import { afterEach, describe, expect, it, vi } from 'vitest';
import { inicioDoDiaUtc, registrar, somarRequisicoes } from '../../workers/monitor-consumo/src/index.js';

afterEach(() => vi.unstubAllGlobals());

describe('monitor de consumo', () => {
  it('soma Workers e Pages Functions', () => {
    const r = { data: { viewer: { accounts: [{ workers: [{ sum: { requests: 1200 } }, { sum: { requests: 300 } }], pages: [{ sum: { requests: 2000 } }] }] } } };
    expect(somarRequisicoes(r)).toBe(3500);
  });
  it('funciona sem o dataset de Pages', () => {
    expect(somarRequisicoes({ data: { viewer: { accounts: [{ workers: [{ sum: { requests: 10 } }] }] } } })).toBe(10);
  });
  it('falha alto se a resposta não tiver a conta (não grava zero por engano)', () => {
    expect(() => somarRequisicoes({ data: { viewer: { accounts: [] } } })).toThrow();
  });
  it('conta o dia a partir da meia-noite UTC (21h em Brasília)', () => {
    expect(inicioDoDiaUtc(new Date('2027-01-10T02:30:00Z'))).toBe('2027-01-10T00:00:00.000Z');
  });
  it('grava no Supabase com a chave secreta e o limite configurado', async () => {
    const chamadas = [];
    vi.stubGlobal('fetch', vi.fn(async (url, init) => {
      chamadas.push({ url, init });
      if (String(url).startsWith('https://api.cloudflare.com')) {
        return new Response(JSON.stringify({ data: { viewer: { accounts: [{ workers: [{ sum: { requests: 51000 } }], pages: [] }] } } }));
      }
      return new Response(JSON.stringify({ percentual: 51, modo_economia: false }));
    }));
    const env = { CF_API_TOKEN: 't', CF_ACCOUNT_ID: 'a', SUPABASE_URL: 'https://p.supabase.co', SUPABASE_CHAVE_SECRETA: 'sb_secret_x', LIMITE_DIARIO: '100000' };
    const r = await registrar(env, new Date('2027-01-10T15:00:00Z'));
    expect(r.requisicoes).toBe(51000);
    const sb = chamadas.find((c) => String(c.url).includes('registrar_uso_cloudflare'));
    expect(sb.init.headers.apikey).toBe('sb_secret_x');
    expect(JSON.parse(sb.init.body)).toEqual({ p_dia: '2027-01-10', p_requisicoes: 51000, p_limite: 100000 });
  });
});

describe('monitor: conta sem dataset de Pages', () => {
  it('refaz a consulta só com Workers', async () => {
    const consultas = [];
    vi.stubGlobal('fetch', vi.fn(async (url, init) => {
      if (String(url).startsWith('https://api.cloudflare.com')) {
        const q = JSON.parse(init.body).query;
        consultas.push(q);
        if (q.includes('pagesFunctions')) return new Response(JSON.stringify({ errors: [{ message: 'unknown field' }] }));
        return new Response(JSON.stringify({ data: { viewer: { accounts: [{ workers: [{ sum: { requests: 42 } }] }] } } }));
      }
      return new Response(JSON.stringify({ percentual: 0 }));
    }));
    const r = await registrar({ CF_API_TOKEN: 't', CF_ACCOUNT_ID: 'a', SUPABASE_URL: 'https://p.supabase.co', SUPABASE_CHAVE_SECRETA: 's' });
    expect(consultas).toHaveLength(2);
    expect(consultas[1]).not.toContain('pagesFunctions');
    expect(consultas[1]).toContain('workersInvocationsAdaptive');
    expect(r.requisicoes).toBe(42);
  });
});
