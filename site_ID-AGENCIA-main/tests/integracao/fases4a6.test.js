// Fases 4 a 6 contra o banco real: aprovações, versões, comentários, notificações, métricas, LGPD.
import { describe, expect, it } from 'vitest';
import { idDoDrive } from '../../servidor/rotas/conteudo.js';
import { usarAmbiente } from './ambiente.js';

const amb = usarAmbiente();
const DRIVE = 'https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrStUvWxYz012345/view?usp=sharing';

describe('conteúdo e aprovações', () => {
  it('fluxo completo: criar, pedir ajuste (com comentário), nova versão, aprovar', async () => {
    const s = await amb.comoAdmin();
    const c = await amb.chamar('POST', '/api/conteudos', { sessao: s, corpo: { cliente_id: amb.ids.clienteA, mes: '2027-02', titulo: 'Reels 1', legenda: 'Oi', link_drive: DRIVE } });
    expect(c.status).toBe(201);
    expect(c.dados.item).toMatchObject({ drive_file_id: '1AbCdEfGhIjKlMnOpQrStUvWxYz012345', status: 'pendente', versao: 1, mes: '2027-02-01' });
    const id = c.dados.item.id;

    const a = await amb.comoClienteA();
    expect((await amb.chamar('POST', `/api/conteudos/${id}/avaliar`, { sessao: a, corpo: { decisao: 'ajustes' } })).status).toBe(400);
    const aj = await amb.chamar('POST', `/api/conteudos/${id}/avaliar`, { sessao: a, corpo: { decisao: 'ajustes', comentario: 'Trocar a música' } });
    expect(aj.status).toBe(200);
    const de_novo = await amb.chamar('POST', `/api/conteudos/${id}/avaliar`, { sessao: a, corpo: { decisao: 'aprovado' } });
    expect(de_novo.dados.erro).toBe('ja_avaliado');

    const n = await amb.chamar('GET', '/api/notificacoes', { sessao: s });
    expect(n.dados.notificacoes.some((x) => x.tipo === 'avaliacao_ajustes')).toBe(true);

    await amb.chamar('POST', `/api/conteudos/${id}`, { sessao: s, corpo: { legenda: 'Nova legenda' } });
    const d = await amb.chamar('GET', `/api/conteudos/${id}`, { sessao: a });
    expect(d.dados.item).toMatchObject({ versao: 2, status: 'pendente' });
    expect(d.dados.versoes[0]).toMatchObject({ versao: 1, status_final: 'ajustes' });
    expect(d.dados.comentarios[0]).toMatchObject({ texto: 'Trocar a música', meu: true });
    expect(d.dados.notas).toBeUndefined();
    expect((await amb.chamar('POST', `/api/conteudos/${id}/avaliar`, { sessao: a, corpo: { decisao: 'aprovado' } })).status).toBe(200);

    // Cliente B não vê, não comenta, não aprova
    const b = await amb.comoClienteB();
    expect((await amb.chamar('GET', `/api/conteudos/${id}`, { sessao: b })).status).toBe(404);
    expect((await amb.chamar('POST', `/api/conteudos/${id}/comentarios`, { sessao: b, corpo: { texto: 'oi' } })).status).toBe(404);
    expect((await amb.chamar('POST', `/api/conteudos/${id}/avaliar`, { sessao: b, corpo: { decisao: 'aprovado' } })).status).toBe(404);
    // Admin não "aprova pelo cliente"
    expect((await amb.chamar('POST', `/api/conteudos/${id}/avaliar`, { sessao: s, corpo: { decisao: 'aprovado' } })).status).toBe(403);
  });
  it('notas internas nunca chegam ao cliente', async () => {
    const s = await amb.comoAdmin();
    const r = await amb.chamar('POST', '/api/roteiros', { sessao: s, corpo: { cliente_id: amb.ids.clienteA, titulo: 'Roteiro 1', texto: 'Cena 1' } });
    await amb.chamar('POST', `/api/roteiros/${r.dados.item.id}/notas`, { sessao: s, corpo: { texto: 'Cliente difícil' } });
    const a = await amb.comoClienteA();
    const d = await amb.chamar('GET', `/api/roteiros/${r.dados.item.id}`, { sessao: a });
    expect(JSON.stringify(d.dados)).not.toContain('Cliente difícil');
    expect((await amb.chamar('POST', `/api/roteiros/${r.dados.item.id}/notas`, { sessao: a, corpo: { texto: 'x' } })).status).toBe(403);
    const ad = await amb.chamar('GET', `/api/roteiros/${r.dados.item.id}`, { sessao: s });
    expect(ad.dados.notas[0].texto).toBe('Cliente difícil');
  });
  it('link do Drive: aceita formatos conhecidos e recusa outros sites', () => {
    expect(idDoDrive('https://drive.google.com/open?id=1AbCdEfGhIjKlMnOpQrStUvWxYz012345')).toBe('1AbCdEfGhIjKlMnOpQrStUvWxYz012345');
    expect(() => idDoDrive('https://evil.test/file/d/1AbCdEfGhIjKlMnOpQrStUvWxYz012345')).toThrow();
    expect(() => idDoDrive('javascript:alert(1)')).toThrow();
  });
});

describe('métricas, notificações e LGPD', () => {
  it('métricas: admin grava; cliente lê só as dele', async () => {
    const s = await amb.comoAdmin();
    expect((await amb.chamar('POST', '/api/metricas', { sessao: s, corpo: { cliente_id: amb.ids.clienteA, mes: '2027-01', seguidores: 1000, alcance: 5000 } })).status).toBe(200);
    expect((await amb.chamar('POST', '/api/metricas', { sessao: s, corpo: { cliente_id: amb.ids.clienteA, mes: '2027-01', seguidores: -1 } })).status).toBe(400);
    const a = await amb.comoClienteA();
    expect((await amb.chamar('GET', '/api/metricas', { sessao: a })).dados.metricas).toHaveLength(1);
    const b = await amb.comoClienteB();
    expect((await amb.chamar('GET', `/api/metricas?cliente=${amb.ids.clienteA}`, { sessao: b })).dados.metricas).toHaveLength(0);
    expect((await amb.chamar('POST', '/api/metricas', { sessao: a, corpo: { cliente_id: amb.ids.clienteA, mes: '2027-02', seguidores: 9 } })).status).toBe(403);
    const n = await amb.chamar('GET', '/api/notificacoes', { sessao: a });
    expect(n.dados.notificacoes.some((x) => x.tipo === 'metricas')).toBe(true);
    await amb.chamar('POST', '/api/notificacoes/lidas', { sessao: a, corpo: {} });
    expect((await amb.chamar('GET', '/api/notificacoes/contagem', { sessao: a })).dados.nao_lidas).toBe(0);
  });
  it('lembrete de compromisso próximo é gerado uma única vez', async () => {
    await amb.sb.sql(`insert into public.atividades (cliente_id, titulo, data) values ($1, 'Gravação amanhã', current_date + 1)`, [amb.ids.clienteA]);
    const a = await amb.comoClienteA();
    await amb.chamar('GET', '/api/notificacoes', { sessao: a });
    const r = await amb.chamar('GET', '/api/notificacoes', { sessao: a });
    expect(r.dados.notificacoes.filter((x) => x.tipo === 'lembrete')).toHaveLength(1);
  });
  it('solicitação do titular, resposta da equipe e exportação restrita', async () => {
    const a = await amb.comoClienteA();
    expect((await amb.chamar('POST', '/api/privacidade/solicitacoes', { sessao: a, corpo: { tipo: 'acesso', descricao: 'Quero meus dados' } })).status).toBe(201);
    expect((await amb.chamar('GET', '/api/admin/solicitacoes', { sessao: a })).status).toBe(403);
    const s = await amb.comoAdmin();
    const l = await amb.chamar('GET', '/api/admin/solicitacoes', { sessao: s });
    expect(l.dados.solicitacoes[0]).toMatchObject({ email: 'a@empresa.test', status: 'aberta' });
    expect((await amb.chamar('POST', `/api/admin/solicitacoes/${l.dados.solicitacoes[0].id}`, { sessao: s, corpo: { status: 'concluida', resposta: 'Enviado.' } })).status).toBe(200);
    const p = await amb.chamar('GET', '/api/privacidade', { sessao: a });
    expect(p.dados.solicitacoes[0]).toMatchObject({ status: 'concluida', resposta: 'Enviado.' });

    const exp = await amb.chamar('GET', `/api/exportar?cliente=${amb.ids.clienteB}`, { sessao: a });
    const json = exp.dados;
    expect(json.cliente.id).toBe(amb.ids.clienteA); // pediu B, recebeu os próprios
    expect(exp.cabecalhos.get('content-disposition')).toMatch(/attachment/);
  });
});
