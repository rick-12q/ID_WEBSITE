// Cadastro feito pelo próprio cliente + aprovação da equipe (banco real).
import { describe, expect, it } from 'vitest';
import { COOKIE_SESSAO } from '../../servidor/http.js';
import { usarAmbiente } from './ambiente.js';

const amb = usarAmbiente();
const NOVO = { nome: 'Carla Souza', empresa: 'Studio Carla', email: 'carla@studio.test', senha: 'Estudio-Novo-2027!', telefone: '(15) 99999-0000' };

async function cadastrar(corpo = NOVO) {
  const r = await amb.chamar('POST', '/api/cadastro', { corpo });
  const c = r.cabecalhos.get('set-cookie')?.match(new RegExp(`${COOKIE_SESSAO}=([^;]*)`))?.[1];
  return { ...r, sessao: c ? { cookie: `${COOKIE_SESSAO}=${c}`, csrf: r.dados?.csrf } : null };
}

describe('cadastro do cliente', () => {
  it('cria a conta aguardando aprovação, sem acesso a dados', async () => {
    const r = await cadastrar();
    expect(r.status).toBe(201);
    expect(r.dados.proximo).toBe('aguardando_aprovacao');
    expect((await amb.chamar('GET', '/api/cliente/resumo', { sessao: r.sessao })).status).toBe(403);
    expect((await amb.chamar('GET', `/api/atividades?cliente=${amb.ids.clienteA}`, { sessao: r.sessao })).status).toBe(403);
    // Login depois também cai em "aguardando"
    const l = await amb.chamar('POST', '/api/login', { corpo: { email: NOVO.email, senha: NOVO.senha } });
    expect(l.dados.proximo).toBe('aguardando_aprovacao');
  });
  it('valida dados e não duplica e-mail', async () => {
    expect((await cadastrar({ ...NOVO, empresa: '' })).status).toBe(400);
    expect((await cadastrar({ ...NOVO, senha: '123' })).status).toBe(400);
    await cadastrar();
    expect((await cadastrar()).status).toBe(409);
    expect((await cadastrar({ ...NOVO, email: 'a@empresa.test' })).status).toBe(409);
  });
  it('admin aprova (cria o cliente) e o cliente passa a ver o painel', async () => {
    const r = await cadastrar();
    const s = await amb.comoAdmin();
    const lista = await amb.chamar('GET', '/api/admin/pedidos', { sessao: s });
    expect(lista.dados.pedidos[0]).toMatchObject({ empresa: 'Studio Carla', email: 'carla@studio.test' });
    const a = await amb.chamar('POST', `/api/admin/pedidos/${lista.dados.pedidos[0].id}/aprovar`, { sessao: s, corpo: {} });
    expect(a.status).toBe(200);
    expect((await amb.chamar('POST', `/api/admin/pedidos/${lista.dados.pedidos[0].id}/aprovar`, { sessao: s, corpo: {} })).status).toBe(409);
    const c = await amb.chamar('GET', '/api/sessao', { sessao: r.sessao });
    expect(c.dados.proximo).toBe('pronto');
    expect((await amb.chamar('GET', '/api/cliente/empresa', { sessao: r.sessao })).dados.empresa.nome_empresa).toBe('Studio Carla');
  });
  it('admin vincula a um cliente existente sem acesso', async () => {
    const s = await amb.comoAdmin();
    const novo = await amb.chamar('POST', '/api/clientes', { sessao: s, corpo: { nome_empresa: 'Já cadastrada' } });
    await cadastrar();
    const p = (await amb.chamar('GET', '/api/admin/pedidos', { sessao: s })).dados.pedidos[0];
    expect((await amb.chamar('POST', `/api/admin/pedidos/${p.id}/aprovar`, { sessao: s, corpo: { cliente_id: amb.ids.clienteA } })).status).toBe(409);
    const ok = await amb.chamar('POST', `/api/admin/pedidos/${p.id}/aprovar`, { sessao: s, corpo: { cliente_id: novo.dados.cliente.id } });
    expect(ok.dados.cliente_id).toBe(novo.dados.cliente.id);
  });
  it('recusar exclui a conta; cliente não aprova a si mesmo', async () => {
    const r = await cadastrar();
    const s = await amb.comoAdmin();
    const p = (await amb.chamar('GET', '/api/admin/pedidos', { sessao: s })).dados.pedidos[0];
    expect((await amb.chamar('POST', `/api/admin/pedidos/${p.id}/aprovar`, { sessao: r.sessao, corpo: {} })).status).toBe(403);
    expect((await amb.chamar('POST', `/api/admin/pedidos/${p.id}/recusar`, { sessao: s })).status).toBe(200);
    const u = await amb.sb.sql(`select count(*)::int n from auth.users where email = $1`, [NOVO.email]);
    expect(u.rows[0].n).toBe(0);
  });
});
