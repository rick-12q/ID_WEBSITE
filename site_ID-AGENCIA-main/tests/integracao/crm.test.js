// CRM ID contra o banco real: acesso só da equipe, automações, trava de versão e prints.
import { describe, expect, it } from 'vitest';
import { usarAmbiente } from './ambiente.js';

const amb = usarAmbiente();
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 73, 72, 68, 82, 0, 0, 0, 1, 0, 0, 0, 1, 8, 6, 0, 0, 0]);

async function novoLead(s, extra = {}) {
  const r = await amb.chamar('POST', '/api/crm/leads', { sessao: s, corpo: { empresa: 'Ateliê Norte', contato: 'Bia', whatsapp: '(15) 99999-0000', instagram: '@ateliegnorte', origem: 'Indicação', servico: 'Social Media 360', valor_mensal: '1.500,00', ...extra } });
  expect(r.status).toBe(201);
  return r.dados.lead;
}

describe('CRM ID', () => {
  it('cliente e visitante não acessam nada do CRM', async () => {
    const a = await amb.comoClienteA();
    expect((await amb.chamar('GET', '/api/crm', { sessao: a })).status).toBe(403);
    expect((await amb.chamar('POST', '/api/crm/leads', { sessao: a, corpo: { empresa: 'X' } })).status).toBe(403);
    expect((await amb.chamar('GET', '/api/crm')).status).toBe(401);
    const r = await amb.sb.sql("select has_table_privilege('anon', 'public.crm_leads', 'select') a");
    expect(r.rows[0].a).toBe(false);
  });

  it('funil completo: contato inicia cadência, não respondeu avança, Ganho cria o cliente no CS', async () => {
    const s = await amb.comoAdmin();
    let lead = await novoLead(s);
    expect(lead).toMatchObject({ etapa: 'lead', whatsapp: '15999990000', instagram: 'ateliegnorte', valor_mensal: 1500, versao: 1 });

    let r = await amb.chamar('POST', `/api/crm/leads/${lead.id}`, { sessao: s, corpo: { versao: lead.versao, campos: { etapa: 'contato' } } });
    expect(r.status).toBe(200);
    lead = r.dados.lead;
    expect(lead).toMatchObject({ etapa: 'contato', cad_trilha: 'fria', cad_estado: 'ativa', cad_passo: 0 });
    expect(lead.primeiro_contato_em).toBeTruthy();

    r = await amb.chamar('POST', `/api/crm/leads/${lead.id}/contatos`, { sessao: s, corpo: { dia: lead.etapa_em, texto: 'Mandei a 1ª mensagem', resposta: 'nao' } });
    expect(r.status).toBe(201);
    expect(r.dados.lead.cad_passo).toBe(1);
    expect(r.dados.aviso).toMatch(/Follow-up marcado/);

    r = await amb.chamar('POST', `/api/crm/leads/${lead.id}/contatos`, { sessao: s, corpo: { dia: lead.etapa_em, texto: 'Respondeu, quer proposta', resposta: 'espera' } });
    expect(r.dados.lead.aguardando_desde).toBeTruthy();
    expect(r.dados.lead.cad_estado).toBe('pausada');

    lead = r.dados.lead;
    r = await amb.chamar('POST', `/api/crm/leads/${lead.id}`, { sessao: s, corpo: { versao: lead.versao, campos: { etapa: 'ganho' } } });
    expect(r.dados.lead).toMatchObject({ etapa: 'ganho', cs_etapa: 'onboarding', cs_servico: 'sm360', cs_proximo_passo: 'Enviar boas-vindas e briefing' });
    expect(r.dados.aviso).toMatch(/Jornada ID/);

    const tudo = await amb.chamar('GET', '/api/crm', { sessao: s });
    expect(tudo.dados.log.filter((l) => l.lead_id === lead.id).map((l) => l.para)).toEqual(expect.arrayContaining(['contato', 'ganho']));
    expect(tudo.dados.contatos.filter((c) => c.lead_id === lead.id)).toHaveLength(2);
  });

  it('trava de versão: a ficha antiga não sobrescreve o que outra pessoa salvou', async () => {
    const s = await amb.comoAdmin();
    const lead = await novoLead(s);
    const primeira = await amb.chamar('POST', `/api/crm/leads/${lead.id}`, { sessao: s, corpo: { versao: lead.versao, campos: { observacoes: 'Nota da Isa' } } });
    expect(primeira.status).toBe(200);
    const velha = await amb.chamar('POST', `/api/crm/leads/${lead.id}`, { sessao: s, corpo: { versao: lead.versao, campos: { observacoes: 'Nota antiga' } } });
    expect(velha.status).toBe(409);
    expect(velha.dados.lead.observacoes).toBe('Nota da Isa');
  });

  it('CS: churn exige motivo; implantação completa move para Ativo e escreve no histórico', async () => {
    const s = await amb.comoAdmin();
    let lead = await novoLead(s, { etapa: 'ganho' });
    expect(lead.cs_etapa).toBe('onboarding');
    const impl = Object.fromEntries(['contrato', 'briefing', 'perfil', 'diagnostico', 'planejamento', 'apresentacao'].map((k) => [k, { feito: true }]));
    let r = await amb.chamar('POST', `/api/crm/leads/${lead.id}`, { sessao: s, corpo: { versao: lead.versao, campos: { cs_implantacao: impl } } });
    expect(r.dados.lead.cs_etapa).toBe('ativo');
    lead = r.dados.lead;
    r = await amb.chamar('POST', `/api/crm/leads/${lead.id}`, { sessao: s, corpo: { versao: lead.versao, campos: { cs_etapa: 'churn' } } });
    expect(r.status).toBe(400);
    r = await amb.chamar('POST', `/api/crm/leads/${lead.id}`, { sessao: s, corpo: { versao: lead.versao, campos: { cs_etapa: 'churn', cs_motivo_churn: 'preco' }, nota: 'Orçamento cortado' } });
    expect(r.dados.lead).toMatchObject({ cs_etapa: 'churn', cs_motivo_churn: 'preco' });
    const tudo = await amb.chamar('GET', '/api/crm', { sessao: s });
    const textos = tudo.dados.contatos.filter((c) => c.lead_id === lead.id && c.sistema).map((c) => c.texto);
    expect(textos.join('\n')).toMatch(/Onboarding · 30 dias → Ativo/);
    expect(textos.join('\n')).toMatch(/Ativo → Churn · Orçamento cortado/);
  });

  it('contato: não aceita dia futuro; editar não muda o follow-up; print entra e sai com o contato', async () => {
    const s = await amb.comoAdmin();
    const lead = await novoLead(s, { etapa: 'contato' });
    const futuro = await amb.chamar('POST', `/api/crm/leads/${lead.id}/contatos`, { sessao: s, corpo: { dia: '2099-01-01', texto: 'x' } });
    expect(futuro.status).toBe(400);
    const r = await amb.chamar('POST', `/api/crm/leads/${lead.id}/contatos`, { sessao: s, corpo: { dia: lead.etapa_em, texto: 'Oi', resposta: 'ok', proximo_followup: '2030-01-07' } });
    expect(r.dados.lead.proximo_followup).toBe('2030-01-07');
    const id = r.dados.contato.id;
    expect((await amb.chamar('POST', `/api/crm/contatos/${id}`, { sessao: s, corpo: { texto: 'Oi, tudo bem?' } })).dados.contato.texto).toBe('Oi, tudo bem?');
    expect((await amb.chamar('POST', `/api/crm/contatos/${id}/print`, { sessao: s, arquivo: PNG, tipo: 'image/png' })).status).toBe(200);
    const print = await amb.chamar('GET', `/api/crm/contatos/${id}/print`, { sessao: s });
    expect(print.cabecalhos.get('content-type')).toBe('image/png');
    const objetos = async () => (await amb.sb.sql("select count(*)::int n from storage.objects where bucket_id = 'crm-prints'")).rows[0].n;
    expect(await objetos()).toBe(1);
    expect((await amb.chamar('POST', `/api/crm/contatos/${id}/excluir`, { sessao: s })).status).toBe(200);
    expect(await objetos()).toBe(0);
    const tudo = await amb.chamar('GET', '/api/crm', { sessao: s });
    expect(tudo.dados.leads.find((l) => l.id === lead.id).proximo_followup).toBe('2030-01-07');
  });
});
