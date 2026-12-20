// Capas de post, links do Drive, arquivo original do roteiro, métricas importadas e consumo — contra o banco real.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { portao } from '../../servidor/middleware.js';
import { despachar } from '../../servidor/roteador.js';
import { usarAmbiente } from './ambiente.js';

const amb = usarAmbiente();
const ID = '1AbCdEfGhIjKlMnOpQrStUvWxYz012345';
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 73, 72, 68, 82, 0, 0, 0, 1, 0, 0, 0, 1, 8, 6, 0, 0, 0]);
const JPG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 16, 74, 70, 73, 70]);

// O Google é simulado: arquivo público devolve imagem; "restrito" devolve a página de login (HTML).
let pedidosAoGoogle = [];
const fetchOriginal = globalThis.fetch;
beforeEach(() => {
  pedidosAoGoogle = [];
  vi.stubGlobal('fetch', async (alvo, opcoes) => {
    const url = new URL(typeof alvo === 'string' ? alvo : alvo.url);
    if (url.hostname === 'drive.google.com') {
      pedidosAoGoogle.push(url);
      if (url.searchParams.get('id') === ID) return new Response(JPG, { headers: { 'content-type': 'image/jpeg' } });
      return new Response('<html>login</html>', { headers: { 'content-type': 'text/html' } });
    }
    return fetchOriginal(alvo, opcoes);
  });
});
afterEach(() => vi.unstubAllGlobals());

async function criarPost(s, extra = {}) {
  const r = await amb.chamar('POST', '/api/conteudos', {
    sessao: s,
    corpo: { cliente_id: amb.ids.clienteA, mes: '2027-03', titulo: 'Post', link_drive: `https://drive.google.com/file/d/${ID}/view?usp=sharing`, ...extra },
  });
  expect(r.status).toBe(201);
  return r;
}

describe('capas dos posts', () => {
  it('sem capa própria, a capa é a miniatura do Drive — para a equipe e para o cliente', async () => {
    const s = await amb.comoAdmin();
    const { dados } = await criarPost(s);
    expect(dados.aviso).toBeNull();
    expect(dados.item).toMatchObject({ capa_propria: false, capa_pos: 50, drive_tipo: 'arquivo', link_drive: `https://drive.google.com/file/d/${ID}/view` });
    expect(dados.item).not.toHaveProperty('capa_path');
    const a = await amb.comoClienteA();
    const r = await amb.chamar('GET', `/api/conteudos/${dados.item.id}/capa`, { sessao: a });
    expect(r.status).toBe(200);
    expect(r.cabecalhos.get('content-type')).toBe('image/jpeg');
    expect(r.cabecalhos.get('x-content-type-options')).toBe('nosniff');
    expect(r.cabecalhos.get('content-security-policy')).toContain('sandbox');
    // O cliente B não vê a capa de outro cliente
    const b = await amb.comoClienteB();
    expect((await amb.chamar('GET', `/api/conteudos/${dados.item.id}/capa`, { sessao: b })).status).toBe(404);
  });

  it('arquivo restrito no Drive: salva, mas avisa como liberar', async () => {
    const s = await amb.comoAdmin();
    const r = await criarPost(s, { link_drive: 'https://drive.google.com/file/d/1RestritoRestritoRestritoRestrito/view' });
    expect(r.dados.aviso).toMatch(/Qualquer pessoa com o link/);
    expect((await amb.chamar('GET', `/api/conteudos/${r.dados.item.id}/capa`, { sessao: s })).status).toBe(404);
  });

  it('capa própria: só a equipe envia; tipo real conferido; cliente vê; voltar para a do Drive apaga o arquivo', async () => {
    const s = await amb.comoAdmin();
    const { dados } = await criarPost(s);
    const id = dados.item.id;
    const a = await amb.comoClienteA();
    expect((await amb.chamar('POST', `/api/conteudos/${id}/capa?pos=30`, { sessao: a, arquivo: PNG, tipo: 'image/png' })).status).toBe(403);
    expect((await amb.chamar('POST', `/api/conteudos/${id}/capa`, { sessao: s, arquivo: new TextEncoder().encode('<svg onload=alert(1)>'), tipo: 'image/png' })).status).toBe(415);
    expect((await amb.chamar('POST', `/api/conteudos/${id}/capa?pos=30`, { sessao: s, arquivo: PNG, tipo: 'image/png' })).status).toBe(200);

    const item = (await amb.chamar('GET', `/api/conteudos/${id}`, { sessao: a })).dados.item;
    expect(item).toMatchObject({ capa_propria: true, capa_pos: 30, status: 'pendente', versao: 1 });
    const capa = await amb.chamar('GET', `/api/conteudos/${id}/capa`, { sessao: a });
    expect(capa.cabecalhos.get('content-type')).toBe('image/png');
    pedidosAoGoogle = [];
    expect((await amb.chamar('GET', `/api/conteudos/${id}/capa`, { sessao: a })).status).toBe(200);
    expect(pedidosAoGoogle).toHaveLength(0); // capa própria não consulta o Google

    // Só o enquadramento muda: sem nova versão, sem pedir nova aprovação
    await amb.chamar('POST', `/api/conteudos/${id}`, { sessao: s, corpo: { capa_pos: 80 } });
    expect((await amb.chamar('GET', `/api/conteudos/${id}`, { sessao: a })).dados.item).toMatchObject({ capa_pos: 80, versao: 1 });

    const objetos = async () => (await amb.sb.sql("select count(*)::int n from storage.objects where bucket_id = 'capas'")).rows[0].n;
    expect(await objetos()).toBe(1);
    expect((await amb.chamar('POST', `/api/conteudos/${id}/capa/remover`, { sessao: s })).status).toBe(200);
    expect(await objetos()).toBe(0);
    expect((await amb.chamar('GET', `/api/conteudos/${id}/capa`, { sessao: a })).cabecalhos.get('content-type')).toBe('image/jpeg');
  });

  it('links do Drive: pasta, documento e resourcekey são guardados e devolvidos', async () => {
    const s = await amb.comoAdmin();
    const pasta = await criarPost(s, { formato: 'carrossel', link_drive: `https://drive.google.com/drive/folders/${ID}?usp=sharing` });
    expect(pasta.dados.item).toMatchObject({ drive_tipo: 'pasta', link_drive: `https://drive.google.com/drive/folders/${ID}` });
    expect(pasta.dados.aviso).toBeNull();
    const rk = await criarPost(s, { formato: 'estatico', link_drive: `https://drive.google.com/file/d/${ID}/view?usp=sharing&resourcekey=0-AbC_d` });
    expect(rk.dados.item).toMatchObject({ drive_resource_key: '0-AbC_d', drive_tipo: 'arquivo' });
    expect(pedidosAoGoogle.at(-1).searchParams.get('resourcekey')).toBe('0-AbC_d');
    const doc = await criarPost(s, { link_drive: `https://docs.google.com/presentation/d/${ID}/edit#slide=1` });
    expect(doc.dados.item.drive_tipo).toBe('apresentacao');
    const ruim = await amb.chamar('POST', '/api/conteudos', { sessao: s, corpo: { cliente_id: amb.ids.clienteA, mes: '2027-03', titulo: 'x', link_drive: `http://drive.google.com/file/d/${ID}/view` } });
    expect(ruim.status).toBe(400);
  });
});

describe('arquivo original do roteiro', () => {
  it('equipe envia PDF; cliente baixa o do próprio roteiro; outro cliente não; formato falso é recusado', async () => {
    const s = await amb.comoAdmin();
    const r = await amb.chamar('POST', '/api/roteiros', { sessao: s, corpo: { cliente_id: amb.ids.clienteA, titulo: 'Roteiro', texto: 'Cena 1' } });
    const id = r.dados.item.id;
    const pdf = new TextEncoder().encode('%PDF-1.4\n1 0 obj<<>>endobj\n%%EOF');
    const nome = encodeURIComponent('Roteiro de Março.pdf');
    expect((await amb.chamar('POST', `/api/roteiros/${id}/arquivo`, { sessao: s, arquivo: new TextEncoder().encode('MZ...'), tipo: 'application/pdf', cabecalhos: { 'x-nome-arquivo': 'x.pdf' } })).status).toBe(415);
    expect((await amb.chamar('POST', `/api/roteiros/${id}/arquivo`, { sessao: s, arquivo: pdf, tipo: 'application/pdf', cabecalhos: { 'x-nome-arquivo': nome } })).status).toBe(200);

    const a = await amb.comoClienteA();
    const item = (await amb.chamar('GET', `/api/roteiros/${id}`, { sessao: a })).dados.item;
    expect(item).toMatchObject({ tem_arquivo: true, arquivo_nome: 'Roteiro de Março.pdf' });
    expect(item).not.toHaveProperty('arquivo_path');
    const baixado = await amb.chamar('GET', `/api/roteiros/${id}/arquivo`, { sessao: a });
    expect(baixado.status).toBe(200);
    expect(baixado.cabecalhos.get('content-type')).toBe('application/pdf');
    expect(baixado.cabecalhos.get('content-disposition')).toMatch(/^attachment; filename="Roteiro de Marco.pdf"; filename\*=UTF-8''Roteiro%20de%20Mar%C3%A7o.pdf$/);
    expect(new TextDecoder().decode(baixado.dados)).toContain('%PDF');
    expect((await amb.chamar('POST', `/api/roteiros/${id}/arquivo`, { sessao: a, arquivo: pdf, tipo: 'application/pdf' })).status).toBe(403);

    const b = await amb.comoClienteB();
    expect((await amb.chamar('GET', `/api/roteiros/${id}/arquivo`, { sessao: b })).status).toBe(404);

    const txt = new TextEncoder().encode('CENA 1\nAção.');
    expect((await amb.chamar('POST', `/api/roteiros/${id}/arquivo`, { sessao: s, arquivo: txt, tipo: 'text/plain', cabecalhos: { 'x-nome-arquivo': 'roteiro.txt' } })).status).toBe(200);
    expect((await amb.sb.sql("select count(*)::int n from storage.objects where bucket_id = 'roteiros'")).rows[0].n).toBe(1);
    expect((await amb.chamar('POST', `/api/roteiros/${id}/arquivo/remover`, { sessao: s })).status).toBe(200);
    expect((await amb.chamar('GET', `/api/roteiros/${id}/arquivo`, { sessao: a })).status).toBe(404);
  });
});

describe('métricas importadas e consumo', () => {
  it('métricas vindas de arquivo ficam marcadas como arquivo_ia', async () => {
    const s = await amb.comoAdmin();
    const r = await amb.chamar('POST', '/api/metricas', { sessao: s, corpo: { cliente_id: amb.ids.clienteA, mes: '2026-11', seguidores: 12480, alcance: 48300, origem: 'arquivo_ia' } });
    expect(r.status).toBe(200);
    const l = await amb.chamar('GET', `/api/metricas?cliente=${amb.ids.clienteA}`, { sessao: s });
    expect(l.dados.metricas[0]).toMatchObject({ origem: 'arquivo_ia', seguidores: 12480 });
    await amb.chamar('POST', '/api/metricas', { sessao: s, corpo: { cliente_id: amb.ids.clienteA, mes: '2026-11', seguidores: 12500, origem: 'qualquer' } });
    expect((await amb.chamar('GET', `/api/metricas?cliente=${amb.ids.clienteA}`, { sessao: s })).dados.metricas[0].origem).toBe('manual');
  });

  it('cada chamada à /api soma 1 no consumo do dia; alertas em 50%; o Worker nunca diminui o número', async () => {
    const pendentes = [];
    const chamar = async (caminho) => {
      const request = new Request(`https://painel.teste${caminho}`, { headers: { 'cf-connecting-ip': '203.0.113.9' } });
      const context = { request, env: amb.env, data: {}, waitUntil: (p) => pendentes.push(p), next: async () => despachar(context) };
      return portao(context);
    };
    for (let i = 0; i < 3; i++) await chamar('/api/eu');
    await Promise.all(pendentes);
    const uso = async () => (await amb.sb.sql("select requisicoes, alerta_50 from public.uso_cloudflare where dia = (now() at time zone 'utc')::date")).rows[0];
    expect((await uso()).requisicoes).toBe(3);

    // O Worker (se publicado) grava um número menor: vale o maior.
    await amb.sb.sql("select public.registrar_uso_cloudflare((now() at time zone 'utc')::date, 1, 100000)");
    expect((await uso()).requisicoes).toBe(3);

    // Perto do limite: ao cruzar 50%, as admins recebem o aviso uma vez.
    await amb.sb.sql("update public.uso_cloudflare set requisicoes = 49999 where dia = (now() at time zone 'utc')::date");
    await chamar('/api/eu');
    await Promise.all(pendentes);
    expect(await uso()).toMatchObject({ requisicoes: 50000, alerta_50: true });
    const avisos = await amb.sb.sql("select count(*)::int n from public.notificacoes where tipo = 'uso_cloudflare'");
    expect(avisos.rows[0].n).toBe(2);

    const s = await amb.comoAdmin();
    const resumo = await amb.chamar('GET', '/api/admin/resumo', { sessao: s });
    expect(resumo.dados.uso.requisicoes).toBeGreaterThanOrEqual(50000);
  });

  it('a função de contagem não é acessível pelo navegador', async () => {
    const r = await amb.sb.sql(
      "select has_function_privilege('authenticated', 'public.contar_uso_cloudflare(integer)', 'execute') a, has_function_privilege('anon', 'public.contar_uso_cloudflare(integer)', 'execute') b"
    );
    expect(r.rows[0]).toEqual({ a: false, b: false });
  });
});
