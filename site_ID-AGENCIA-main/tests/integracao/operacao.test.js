// Fase 3 contra o banco real: cronograma e estratégias.
import { describe, expect, it } from 'vitest';
import { usarAmbiente } from './ambiente.js';

const amb = usarAmbiente();
const BRANDBOOK = '<!DOCTYPE html><html><head><style>body{color:#123}</style></head><body><h1>Brandbook A</h1><span data-hex="#112233" onclick="copyHex(this)">#112233</span><script>alert(1)</script></body></html>';

describe('cronograma', () => {
  it('admin cria, edita, move e exclui; cliente só lê o dele', async () => {
    const s = await amb.comoAdmin();
    const c = await amb.chamar('POST', '/api/atividades', {
      sessao: s,
      corpo: { cliente_id: amb.ids.clienteA, titulo: 'Gravação de reels', data: '2027-02-10', horario: '14:30', categoria: 'gravacao', descricao: 'Linha 1\nLinha 2' },
    });
    expect(c.status).toBe(201);
    expect(c.dados.atividade).toMatchObject({ status: 'a_fazer', categoria: 'gravacao', horario: '14:30:00', descricao: 'Linha 1\nLinha 2' });
    const id = c.dados.atividade.id;

    const m = await amb.chamar('POST', `/api/atividades/${id}`, { sessao: s, corpo: { status: 'em_andamento' } });
    expect(m.dados.atividade.status).toBe('em_andamento');
    const e = await amb.chamar('POST', `/api/atividades/${id}`, { sessao: s, corpo: { titulo: 'Gravação (nova data)', data: '2027-02-11', horario: '' } });
    expect(e.dados.atividade).toMatchObject({ titulo: 'Gravação (nova data)', data: '2027-02-11', horario: null });

    const a = await amb.comoClienteA();
    const la = await amb.chamar('GET', `/api/atividades?cliente=${amb.ids.clienteB}`, { sessao: a });
    expect(la.dados.atividades.map((x) => x.id)).toEqual([id]); // pediu o B, recebeu só o dele (A)
    const b = await amb.comoClienteB();
    expect((await amb.chamar('GET', '/api/atividades', { sessao: b })).dados.atividades).toEqual([]);

    expect((await amb.chamar('POST', `/api/atividades/${id}`, { sessao: a, corpo: { status: 'concluida' } })).status).toBe(403);
    expect((await amb.chamar('POST', `/api/atividades/${id}/excluir`, { sessao: a })).status).toBe(403);
    expect((await amb.chamar('POST', '/api/atividades', { sessao: a, corpo: { cliente_id: amb.ids.clienteA, titulo: 'x', data: '2027-01-01' } })).status).toBe(403);

    expect((await amb.chamar('POST', `/api/atividades/${id}/excluir`, { sessao: s })).status).toBe(200);
    expect((await amb.chamar('POST', `/api/atividades/${id}/excluir`, { sessao: s })).status).toBe(404);
  });
  it('filtra por período e valida dados', async () => {
    const s = await amb.comoAdmin();
    for (const data of ['2027-01-31', '2027-02-01', '2027-02-28', '2027-03-01']) {
      await amb.chamar('POST', '/api/atividades', { sessao: s, corpo: { cliente_id: amb.ids.clienteA, titulo: data, data } });
    }
    const r = await amb.chamar('GET', `/api/atividades?cliente=${amb.ids.clienteA}&de=2027-02-01&ate=2027-02-28`, { sessao: s });
    expect(r.dados.atividades.map((x) => x.titulo)).toEqual(['2027-02-01', '2027-02-28']);
    const ruins = [
      { titulo: '', data: '2027-01-01' },
      { titulo: 'x', data: '2027-02-30' },
      { titulo: 'x', data: '2027-01-01', horario: '25:00' },
      { titulo: 'x', data: '2027-01-01', categoria: 'festa' },
      { titulo: 'x', data: '2027-01-01', status: 'arquivada' },
    ];
    for (const corpo of ruins) {
      expect((await amb.chamar('POST', '/api/atividades', { sessao: s, corpo: { cliente_id: amb.ids.clienteA, ...corpo } })).status).toBe(400);
    }
  });
});

describe('estratégias', () => {
  it('rascunho fica invisível ao cliente até publicar', async () => {
    const s = await amb.comoAdmin();
    const salvo = await amb.chamar('POST', '/api/estrategias/brandbook/rascunho', { sessao: s, corpo: { cliente_id: amb.ids.clienteA, html: BRANDBOOK } });
    expect(salvo.status).toBe(200);

    const a = await amb.comoClienteA();
    expect((await amb.chamar('GET', '/api/estrategias', { sessao: a })).dados.estrategias).toEqual([]);
    expect((await amb.chamar('GET', '/api/estrategias/brandbook/html', { sessao: a })).status).toBe(404);
    expect((await amb.chamar('GET', '/api/estrategias/brandbook/html?fonte=rascunho', { sessao: a })).status).toBe(404);

    const lista = await amb.chamar('GET', `/api/estrategias?cliente=${amb.ids.clienteA}`, { sessao: s });
    expect(lista.dados.estrategias.find((e) => e.tipo === 'brandbook')).toMatchObject({ publicado: false, tem_rascunho: true, rascunho_pendente: true });

    const pub = await amb.chamar('POST', '/api/estrategias/brandbook/publicar', { sessao: s, corpo: { cliente_id: amb.ids.clienteA } });
    expect(pub.status).toBe(200);
    const ver = await amb.chamar('GET', '/api/estrategias/brandbook/html', { sessao: a });
    expect(ver.dados.html).toBe(BRANDBOOK); // guardado como foi colado; a limpeza é no visualizador isolado

    // Cliente B não vê o do A, nem pedindo pelo id
    const b = await amb.comoClienteB();
    expect((await amb.chamar('GET', `/api/estrategias/brandbook/html?cliente=${amb.ids.clienteA}`, { sessao: b })).status).toBe(404);

    // Editar o rascunho não muda o que o cliente vê
    await amb.chamar('POST', '/api/estrategias/brandbook/rascunho', { sessao: s, corpo: { cliente_id: amb.ids.clienteA, html: '<h1>v2</h1>' } });
    expect((await amb.chamar('GET', '/api/estrategias/brandbook/html', { sessao: a })).dados.html).toBe(BRANDBOOK);

    await amb.chamar('POST', '/api/estrategias/brandbook/publicar', { sessao: s, corpo: { cliente_id: amb.ids.clienteA } });
    expect((await amb.chamar('GET', '/api/estrategias/brandbook/html', { sessao: a })).dados.html).toBe('<h1>v2</h1>');

    const versoes = await amb.chamar('GET', `/api/estrategias/brandbook/versoes?cliente=${amb.ids.clienteA}`, { sessao: s });
    expect(versoes.dados.versoes).toHaveLength(2);
    expect(versoes.dados.versoes[0].autor).toBe('Duda');
    const rest = await amb.chamar('POST', `/api/estrategias/versoes/${versoes.dados.versoes[1].id}/restaurar`, { sessao: s });
    expect(rest.status).toBe(200);
    expect((await amb.chamar('GET', `/api/estrategias/brandbook/html?cliente=${amb.ids.clienteA}&fonte=rascunho`, { sessao: s })).dados.html).toBe(BRANDBOOK);

    await amb.chamar('POST', '/api/estrategias/brandbook/despublicar', { sessao: s, corpo: { cliente_id: amb.ids.clienteA } });
    expect((await amb.chamar('GET', '/api/estrategias/brandbook/html', { sessao: a })).status).toBe(404);
  });
  it('cliente não salva, não publica, não vê versões', async () => {
    const a = await amb.comoClienteA();
    expect((await amb.chamar('POST', '/api/estrategias/brandbook/rascunho', { sessao: a, corpo: { cliente_id: amb.ids.clienteA, html: '<p>x</p>' } })).status).toBe(403);
    expect((await amb.chamar('POST', '/api/estrategias/brandbook/publicar', { sessao: a, corpo: { cliente_id: amb.ids.clienteA } })).status).toBe(403);
    expect((await amb.chamar('GET', '/api/estrategias/brandbook/versoes', { sessao: a })).status).toBe(403);
  });
  it('limites: publicar sem rascunho, HTML vazio, não-HTML e acima de 1 MB', async () => {
    const s = await amb.comoAdmin();
    const sem = await amb.chamar('POST', '/api/estrategias/diagnostico/publicar', { sessao: s, corpo: { cliente_id: amb.ids.clienteA } });
    expect(sem.status).toBe(409);
    expect(sem.dados.erro).toBe('sem_rascunho');
    expect((await amb.chamar('POST', '/api/estrategias/diagnostico/rascunho', { sessao: s, corpo: { cliente_id: amb.ids.clienteA, html: '   ' } })).status).toBe(400);
    expect((await amb.chamar('POST', '/api/estrategias/diagnostico/rascunho', { sessao: s, corpo: { cliente_id: amb.ids.clienteA, html: 'só texto' } })).status).toBe(400);
    const grande = `<p>${'x'.repeat(1024 * 1024)}</p>`;
    expect((await amb.chamar('POST', '/api/estrategias/diagnostico/rascunho', { sessao: s, corpo: { cliente_id: amb.ids.clienteA, html: grande } })).status).toBe(413);
    expect((await amb.chamar('POST', '/api/estrategias/outro/rascunho', { sessao: s, corpo: { cliente_id: amb.ids.clienteA, html: '<p>x</p>' } })).status).toBe(400);
  });
});
