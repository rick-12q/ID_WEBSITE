// Fase 2 contra o banco real: clientes, acessos, logos, status, histórico, dashboards.
import { describe, expect, it } from 'vitest';
import { usarAmbiente } from './ambiente.js';

const amb = usarAmbiente();
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 73, 72, 68, 82]);

describe('clientes: permissões', () => {
  it('admin sem código recebe mfa_necessario em qualquer operação de cliente', async () => {
    const s = await amb.comoAdminSemMfa();
    const r = await amb.chamar('GET', '/api/clientes', { sessao: s });
    expect(r.status).toBe(403);
    expect(r.dados).toMatchObject({ erro: 'mfa_necessario', fator: 'verificar' });
  });
  it('depois do código, a mesma operação funciona (step-up)', async () => {
    const s = await amb.comoAdminSemMfa();
    expect((await amb.chamar('POST', '/api/mfa/verificar', { sessao: s, corpo: { codigo: '123456' } })).status).toBe(200);
    const r = await amb.chamar('GET', '/api/clientes', { sessao: s });
    expect(r.status).toBe(200);
    expect(r.dados.clientes.map((c) => c.nome_empresa)).toEqual(['Empresa A', 'Empresa B']);
  });
  it('cliente não lista, não cria, não edita clientes', async () => {
    const s = await amb.comoClienteA();
    expect((await amb.chamar('GET', '/api/clientes', { sessao: s })).status).toBe(403);
    expect((await amb.chamar('POST', '/api/clientes', { sessao: s, corpo: { nome_empresa: 'X' } })).status).toBe(403);
    expect((await amb.chamar('POST', `/api/clientes/${amb.ids.clienteA}`, { sessao: s, corpo: { nome_empresa: 'Hack' } })).status).toBe(403);
    const nome = await amb.sb.sql('select nome_empresa from public.clientes where id = $1', [amb.ids.clienteA]);
    expect(nome.rows[0].nome_empresa).toBe('Empresa A');
  });
  it('sem sessão: 401; sem CSRF: 403', async () => {
    expect((await amb.chamar('GET', '/api/clientes')).status).toBe(401);
    const s = await amb.comoAdmin();
    const r = await amb.chamar('POST', '/api/clientes', { sessao: s, csrf: 'errado', corpo: { nome_empresa: 'X' } });
    expect(r.status).toBe(403);
    expect(r.dados.erro).toBe('csrf');
  });
});

describe('clientes: CRUD', () => {
  it('cria, valida e edita', async () => {
    const s = await amb.comoAdmin();
    const ruim = await amb.chamar('POST', '/api/clientes', { sessao: s, corpo: { nome_empresa: '', cor_primaria: 'azul' } });
    expect(ruim.status).toBe(400);
    expect(ruim.dados.campo).toBe('nome_empresa');
    const cor = await amb.chamar('POST', '/api/clientes', { sessao: s, corpo: { nome_empresa: 'Nova', cor_primaria: 'azul' } });
    expect(cor.dados.campo).toBe('cor_primaria');

    const r = await amb.chamar('POST', '/api/clientes', {
      sessao: s,
      corpo: { nome_empresa: '  Clínica   Nova ', contato_email: 'Contato@Clinica.TEST', cor_primaria: '#aa00cc', instagram: '@clinica.nova', status: 'arquivado', id: '00000000-0000-0000-0000-000000000000' },
    });
    expect(r.status).toBe(201);
    expect(r.dados.cliente).toMatchObject({ nome_empresa: 'Clínica Nova', contato_email: 'contato@clinica.test', cor_primaria: '#AA00CC', instagram: 'clinica.nova', status: 'ativo' });
    expect(r.dados.cliente.id).not.toBe('00000000-0000-0000-0000-000000000000');

    const e = await amb.chamar('POST', `/api/clientes/${r.dados.cliente.id}`, { sessao: s, corpo: { contato_nome: 'Dra. Paula', status: 'suspenso' } });
    expect(e.status).toBe(200);
    expect(e.dados.cliente).toMatchObject({ contato_nome: 'Dra. Paula', status: 'ativo' });
  });
  it('busca e filtro por status', async () => {
    const s = await amb.comoAdmin();
    const r = await amb.chamar('GET', '/api/clientes?busca=a%20B', { sessao: s });
    expect(r.dados.clientes.map((c) => c.nome_empresa)).toEqual(['Empresa B']);
    const inj = await amb.chamar('GET', '/api/clientes?busca=%2A%29%2Cid.eq.x', { sessao: s });
    expect(inj.status).toBe(200);
    const st = await amb.chamar('GET', '/api/clientes?status=hack', { sessao: s });
    expect(st.status).toBe(400);
  });
  it('detalhe traz o acesso; id inválido é recusado', async () => {
    const s = await amb.comoAdmin();
    const r = await amb.chamar('GET', `/api/clientes/${amb.ids.clienteA}`, { sessao: s });
    expect(r.dados.acesso).toMatchObject({ email: 'a@empresa.test', bloqueado: false });
    expect((await amb.chamar('GET', '/api/clientes/nao-e-uuid', { sessao: s })).status).toBe(400);
    expect((await amb.chamar('GET', '/api/clientes/00000000-0000-0000-0000-000000000000', { sessao: s })).status).toBe(404);
  });
  it('exclusão: só sem dados; com dados, pede para arquivar', async () => {
    const s = await amb.comoAdmin();
    const com = await amb.chamar('POST', `/api/clientes/${amb.ids.clienteA}/excluir`, { sessao: s });
    expect(com.status).toBe(409);
    expect(com.dados.erro).toBe('cliente_com_dados');
    const novo = await amb.chamar('POST', '/api/clientes', { sessao: s, corpo: { nome_empresa: 'Temporário' } });
    const ok = await amb.chamar('POST', `/api/clientes/${novo.dados.cliente.id}/excluir`, { sessao: s });
    expect(ok.status).toBe(200);
  });
});

describe('acesso do cliente', () => {
  it('cria acesso com senha temporária, que obriga troca no primeiro login', async () => {
    const s = await amb.comoAdmin();
    const novo = await amb.chamar('POST', '/api/clientes', { sessao: s, corpo: { nome_empresa: 'Studio C' } });
    const id = novo.dados.cliente.id;
    const r = await amb.chamar('POST', `/api/clientes/${id}/acesso`, { sessao: s, corpo: { email: 'Contato@StudioC.test', nome: 'Carla' } });
    expect(r.status).toBe(201);
    expect(r.cabecalhos.get('cache-control')).toBe('no-store');
    expect(r.dados.senha_temporaria).toMatch(/^[A-Za-z2-9]{4}(-[A-Za-z2-9]{4}){3}$/);

    const c = await amb.entrar('contato@studioc.test', r.dados.senha_temporaria);
    expect(c.situacao.proximo).toBe('trocar_senha');
    // Antes de trocar a senha, os dados ficam bloqueados.
    expect((await amb.chamar('GET', '/api/cliente/resumo', { sessao: c })).dados.erro).toBe('etapa_pendente');

    const segundo = await amb.chamar('POST', `/api/clientes/${id}/acesso`, { sessao: s, corpo: { email: 'outro@studioc.test' } });
    expect(segundo.status).toBe(409);
  });
  it('e-mail já usado não cria conta duplicada nem deixa usuário solto', async () => {
    const s = await amb.comoAdmin();
    const novo = await amb.chamar('POST', '/api/clientes', { sessao: s, corpo: { nome_empresa: 'Studio D' } });
    const r = await amb.chamar('POST', `/api/clientes/${novo.dados.cliente.id}/acesso`, { sessao: s, corpo: { email: 'duda@id.test' } });
    expect(r.status).toBe(409);
    expect(r.dados.erro).toBe('email_em_uso');
    const perfis = await amb.sb.sql(`select count(*)::int n from public.perfis where cliente_id = $1`, [novo.dados.cliente.id]);
    expect(perfis.rows[0].n).toBe(0);
  });
  it('não cria acesso para cliente suspenso', async () => {
    const s = await amb.comoAdmin();
    const novo = await amb.chamar('POST', '/api/clientes', { sessao: s, corpo: { nome_empresa: 'Studio E' } });
    await amb.chamar('POST', `/api/clientes/${novo.dados.cliente.id}/status`, { sessao: s, corpo: { status: 'suspenso' } });
    const r = await amb.chamar('POST', `/api/clientes/${novo.dados.cliente.id}/acesso`, { sessao: s, corpo: { email: 'e@e.test' } });
    expect(r.status).toBe(409);
    const usuarios = await amb.sb.sql(`select count(*)::int n from auth.users where email = 'e@e.test'`);
    expect(usuarios.rows[0].n).toBe(0);
  });
  it('nova senha temporária invalida a anterior e exige troca', async () => {
    const s = await amb.comoAdmin();
    const r = await amb.chamar('POST', `/api/clientes/${amb.ids.clienteA}/acesso/nova-senha`, { sessao: s });
    expect(r.status).toBe(200);
    await expect(amb.comoClienteA()).rejects.toThrow(/login falhou/);
    const c = await amb.entrar('a@empresa.test', r.dados.senha_temporaria);
    expect(c.situacao.proximo).toBe('trocar_senha');
  });
  it('cliente não gera senha nem cria acesso para ninguém', async () => {
    const c = await amb.comoClienteA();
    expect((await amb.chamar('POST', `/api/clientes/${amb.ids.clienteB}/acesso/nova-senha`, { sessao: c })).status).toBe(403);
    expect((await amb.chamar('POST', `/api/clientes/${amb.ids.clienteB}/acesso`, { sessao: c, corpo: { email: 'x@x.test' } })).status).toBe(403);
  });
  it('limite de criações por hora', async () => {
    const s = await amb.comoAdmin();
    await amb.sb.sql(
      `insert into public.limites_acao (user_id, acao, janela, contagem)
       values ($1, 'nova_senha', to_timestamp(floor(extract(epoch from now()) / 3600) * 3600), 20)`,
      [amb.ids.admin]
    );
    const r = await amb.chamar('POST', `/api/clientes/${amb.ids.clienteA}/acesso/nova-senha`, { sessao: s });
    expect(r.status).toBe(429);
  });
});

describe('status do cliente', () => {
  it('suspender derruba o acesso do cliente (banco + login) e reativar devolve', async () => {
    const c = await amb.comoClienteA();
    expect((await amb.chamar('GET', '/api/cliente/resumo', { sessao: c })).status).toBe(200);

    const s = await amb.comoAdmin();
    const r = await amb.chamar('POST', `/api/clientes/${amb.ids.clienteA}/status`, { sessao: s, corpo: { status: 'suspenso' } });
    expect(r.dados).toMatchObject({ status: 'suspenso', acesso_bloqueado: true });
    // A sessão já aberta perde o acesso (o token foi revogado / RLS nega).
    const depois = await amb.chamar('GET', '/api/cliente/resumo', { sessao: c });
    expect([401, 403]).toContain(depois.status);
    await expect(amb.comoClienteA()).rejects.toThrow(/login falhou/);

    await amb.chamar('POST', `/api/clientes/${amb.ids.clienteA}/status`, { sessao: s, corpo: { status: 'ativo' } });
    const volta = await amb.comoClienteA();
    expect((await amb.chamar('GET', '/api/cliente/resumo', { sessao: volta })).status).toBe(200);
  });
  it('status inválido é recusado', async () => {
    const s = await amb.comoAdmin();
    expect((await amb.chamar('POST', `/api/clientes/${amb.ids.clienteA}/status`, { sessao: s, corpo: { status: 'deletado' } })).status).toBe(400);
  });
});

describe('logo', () => {
  it('admin envia PNG; o cliente vê só a própria; outro cliente não', async () => {
    const s = await amb.comoAdmin();
    const up = await amb.chamar('POST', `/api/clientes/${amb.ids.clienteA}/logo`, { sessao: s, arquivo: PNG, tipo: 'image/png' });
    expect(up.status).toBe(200);

    const a = await amb.comoClienteA();
    const ver = await amb.chamar('GET', `/api/clientes/${amb.ids.clienteA}/logo`, { sessao: a });
    expect(ver.status).toBe(200);
    expect(ver.cabecalhos.get('content-type')).toBe('image/png');
    expect(ver.cabecalhos.get('x-content-type-options')).toBe('nosniff');

    const b = await amb.comoClienteB();
    expect((await amb.chamar('GET', `/api/clientes/${amb.ids.clienteA}/logo`, { sessao: b })).status).toBe(404);
  });
  it('recusa arquivo que não é imagem (mesmo dizendo ser PNG) e arquivo grande', async () => {
    const s = await amb.comoAdmin();
    const html = new TextEncoder().encode('<svg onload=alert(1)>');
    const r = await amb.chamar('POST', `/api/clientes/${amb.ids.clienteA}/logo`, { sessao: s, arquivo: html, tipo: 'image/png' });
    expect(r.status).toBe(415);
    const grande = new Uint8Array(2 * 1024 * 1024 + 1);
    grande.set(PNG);
    expect((await amb.chamar('POST', `/api/clientes/${amb.ids.clienteA}/logo`, { sessao: s, arquivo: grande, tipo: 'image/png' })).status).toBe(413);
  });
  it('trocar a logo remove a anterior; remover limpa', async () => {
    const s = await amb.comoAdmin();
    await amb.chamar('POST', `/api/clientes/${amb.ids.clienteA}/logo`, { sessao: s, arquivo: PNG, tipo: 'image/png' });
    await amb.chamar('POST', `/api/clientes/${amb.ids.clienteA}/logo`, { sessao: s, arquivo: PNG, tipo: 'image/png' });
    expect((await amb.sb.sql(`select count(*)::int n from storage.objects where bucket_id = 'logos'`)).rows[0].n).toBe(1);
    await amb.chamar('POST', `/api/clientes/${amb.ids.clienteA}/logo/remover`, { sessao: s });
    expect((await amb.sb.sql(`select count(*)::int n from storage.objects where bucket_id = 'logos'`)).rows[0].n).toBe(0);
  });
  it('cliente não envia logo', async () => {
    const a = await amb.comoClienteA();
    expect((await amb.chamar('POST', `/api/clientes/${amb.ids.clienteA}/logo`, { sessao: a, arquivo: PNG, tipo: 'image/png' })).status).toBe(403);
  });
});

describe('dashboards e histórico', () => {
  it('resumo do admin e do cliente refletem só o permitido', async () => {
    await amb.sb.sql(`insert into public.atividades (cliente_id, titulo, data) values ($1, 'Gravação A', current_date + 1), ($2, 'Gravação B', current_date + 1)`, [amb.ids.clienteA, amb.ids.clienteB]);
    const s = await amb.comoAdmin();
    const ra = await amb.chamar('GET', '/api/admin/resumo', { sessao: s });
    expect(ra.dados.resumo).toMatchObject({ clientes_ativos: 2, atividades_semana: 2 });
    const a = await amb.comoClienteA();
    const rc = await amb.chamar('GET', '/api/cliente/resumo', { sessao: a });
    expect(rc.dados.resumo.atividades_semana).toBe(1);
    expect(rc.dados.resumo.proximas_atividades.map((x) => x.titulo)).toEqual(['Gravação A']);
    expect((await amb.chamar('GET', '/api/admin/resumo', { sessao: a })).status).toBe(403);
  });
  it('histórico registra autor e mudança de status', async () => {
    const s = await amb.comoAdmin();
    await amb.chamar('POST', `/api/clientes/${amb.ids.clienteB}/status`, { sessao: s, corpo: { status: 'suspenso' } });
    const h = await amb.chamar('GET', `/api/clientes/${amb.ids.clienteB}/historico`, { sessao: s });
    expect(h.dados.historico[0]).toMatchObject({ tabela: 'clientes', acao: 'alterado', autor: 'Duda', status_anterior: 'ativo', status_atual: 'suspenso' });
  });
  it('empresa do cliente', async () => {
    const a = await amb.comoClienteA();
    const r = await amb.chamar('GET', '/api/cliente/empresa', { sessao: a });
    expect(r.dados.empresa).toMatchObject({ id: amb.ids.clienteA, nome_empresa: 'Empresa A', tem_logo: false });
  });
});
