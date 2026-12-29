// Automações do CRM ID (regras puras, sem banco)
import { describe, expect, it } from 'vitest';
import * as R from '../../src/painel/crm/regras.js';

const base = { id: 'x', empresa: 'Ateliê', etapa: 'lead', etapa_em: '2026-12-01', cad_modo: 'auto', cad_estado: 'parada', cad_passo: 0, origem: 'Prospecção ativa' };

describe('datas', () => {
  it('fim de semana vai para segunda e dias úteis pulam sábado e domingo', () => {
    expect(R.diaUtil('2027-01-02')).toBe('2027-01-04'); // sábado
    expect(R.diaUtil('2027-01-03')).toBe('2027-01-04'); // domingo
    expect(R.somarDiasUteis('2026-12-31', 2)).toBe('2027-01-04');
    expect(R.somarMeses('2026-08-31', 6)).toBe('2027-02-28');
  });
});

describe('funil', () => {
  it('Novo lead → Primeiro contato: grava 1º contato e inicia Base fria (D0)', () => {
    const r = R.mudarEtapa(base, 'contato', '2026-12-14');
    expect(r.campos).toMatchObject({ etapa: 'contato', etapa_em: '2026-12-14', primeiro_contato_em: '2026-12-14', cad_trilha: 'fria', cad_estado: 'ativa', cad_passo: 0, proximo_followup: '2026-12-14' });
    expect(r.log).toEqual({ funil: 'vendas', de: 'lead', para: 'contato', dia: '2026-12-14' });
  });
  it('origem Black Friday ou Ex-cliente usa Reativação', () => {
    expect(R.mudarEtapa({ ...base, origem: 'Black Friday' }, 'contato', '2026-12-14').campos.cad_trilha).toBe('reativacao');
    expect(R.mudarEtapa({ ...base, origem: 'Ex-cliente' }, 'contato', '2026-12-14').campos.cad_trilha).toBe('reativacao');
  });
  it('Proposta inicia Pós-proposta; Negociação continua a mesma cadência', () => {
    const p = R.mudarEtapa({ ...base, etapa: 'reuniao' }, 'proposta', '2026-12-14').campos;
    expect(p).toMatchObject({ cad_trilha: 'proposta', cad_inicio: '2026-12-14', cad_passo: 0 });
    const n = R.mudarEtapa({ ...base, ...p, cad_passo: 2 }, 'negociacao', '2026-12-16').campos;
    expect(n.cad_passo).toBeUndefined();
  });
  it('Ganho cria o cliente no CS em Onboarding, renovação em 6 meses', () => {
    const r = R.mudarEtapa({ ...base, etapa: 'negociacao', servico: 'Social Media 360' }, 'ganho', '2026-12-14');
    expect(r.cs).toBe(true);
    expect(r.campos).toMatchObject({ ganho_em: '2026-12-14', cs_etapa: 'onboarding', cs_renovacao: '2027-06-14', cs_servico: 'sm360', cs_proximo_passo: 'Enviar boas-vindas e briefing', cad_estado: 'parada' });
    expect(r.campos.cs_implantacao.contrato.feito).toBe(true);
  });
  it('sair de Perdido conta como Voltou; ir para Perdido para a cadência', () => {
    expect(R.mudarEtapa({ ...base, etapa: 'perdido' }, 'contato', '2026-12-14').campos.voltou_em).toBe('2026-12-14');
    expect(R.mudarEtapa({ ...base, etapa: 'contato', cad_estado: 'ativa' }, 'perdido', '2026-12-14').campos.cad_estado).toBe('parada');
  });
  it('cadência desligada não começa', () => {
    expect(R.mudarEtapa({ ...base, cad_modo: 'off' }, 'contato', '2026-12-14').campos.cad_trilha).toBeNull();
  });
});

describe('registrar contato', () => {
  const ativo = { ...base, etapa: 'contato', cad_trilha: 'fria', cad_inicio: '2026-12-14', cad_passo: 0, cad_estado: 'ativa', proximo_followup: '2026-12-14' };
  it('não respondeu: avança a cadência para o passo seguinte (D+3)', () => {
    expect(R.registrarContato(ativo, { dia: '2026-12-14', resposta: 'nao' }).campos).toMatchObject({ cad_passo: 1, proximo_followup: '2026-12-17' });
  });
  it('D+7 sem resposta: passo no domingo vai para segunda', () => {
    const r = R.registrarContato({ ...ativo, cad_inicio: '2026-12-13', cad_passo: 1 }, { dia: '2026-12-16', resposta: 'nao' });
    expect(r.campos.proximo_followup).toBe('2026-12-21'); // 13 + 7 = domingo 20 → segunda 21
  });
  it('último passo sem resposta encerra e sugere Perdido', () => {
    const r = R.registrarContato({ ...ativo, cad_passo: 2 }, { dia: '2026-12-21', resposta: 'nao' });
    expect(r.campos).toMatchObject({ cad_estado: 'encerrada', proximo_followup: null });
    expect(r.aviso).toMatch(/Perdido/);
  });
  it('respondeu pausa a cadência; "preciso retornar" marca espera e follow-up hoje', () => {
    expect(R.registrarContato(ativo, { resposta: 'ok' }).campos.cad_estado).toBe('pausada');
    const e = R.registrarContato(ativo, { resposta: 'espera' }, '2026-12-15T13:00:00Z').campos;
    expect(e).toMatchObject({ cad_estado: 'pausada', aguardando_desde: '2026-12-15T13:00:00Z', proximo_followup: R.diaUtil(R.hoje()) });
  });
  it('data escolhida à mão vence; "sem próximo passo" limpa', () => {
    expect(R.registrarContato(ativo, { resposta: 'ok', proximo_followup: '2027-01-09' }).campos.proximo_followup).toBe('2027-01-11');
    expect(R.registrarContato(ativo, { resposta: 'nao', proximo_followup: null }).campos.proximo_followup).toBeNull();
  });
  it('mudar a etapa no mesmo registro aplica as regras da etapa', () => {
    const r = R.registrarContato(ativo, { resposta: 'ok', etapa: 'reuniao' });
    expect(r.log.para).toBe('reuniao');
  });
});

describe('CS e indicadores', () => {
  it('renovação em até 60 dias é calculada; Renovado volta para Ativo após 30 dias', () => {
    expect(R.csEtapaVisivel({ cs_etapa: 'ativo', cs_renovacao: '2027-02-01' }, '2026-12-15')).toBe('renovacao60');
    expect(R.csEtapaVisivel({ cs_etapa: 'ativo', cs_renovacao: '2027-06-01' }, '2026-12-15')).toBe('ativo');
    expect(R.csEtapaVisivel({ cs_etapa: 'renovado', cs_etapa_em: '2026-11-01', cs_renovacao: '2027-05-01' }, '2026-12-15')).toBe('ativo');
    expect(R.mudarEtapaCs({ cs_etapa: 'ativo' }, 'renovacao60').historico).toBeNull();
    expect(R.mudarEtapaCs({ cs_etapa: 'ativo' }, 'churn', '2026-12-15')).toMatchObject({ campos: { cs_churn_em: '2026-12-15' }, historico: 'CS: Ativo → Churn' });
  });
  it('filtro por pessoa inclui Isa e Duda e Equipe', () => {
    expect(['isa', 'duda', 'socias', 'equipe'].filter((r) => R.daPessoa(r, 'isa'))).toEqual(['isa', 'socias', 'equipe']);
  });
  it('indicadores contam pelo log e pelos contatos do período', () => {
    const leads = [{ id: 'a', primeiro_contato_em: '2026-12-14' }, { id: 'b', primeiro_contato_em: '2026-11-01' }];
    const contatos = [{ lead_id: 'a', dia: '2026-12-14', resposta: 'nao' }, { lead_id: 'b', dia: '2026-12-15', resposta: 'ok' }, { lead_id: 'b', dia: '2026-12-15', sistema: true }];
    const log = [{ lead_id: 'b', funil: 'vendas', de: 'perdido', para: 'reuniao', dia: '2026-12-15' }];
    expect(R.indicadores(leads, contatos, log, 'semana', '2026-12-16')).toMatchObject({ novos: 1, followups: 1, responderam: 1, reunioes: 1, voltaram: 1 });
  });
  it('prazos do ciclo ficam distribuídos nos dias úteis do mês', () => {
    const p = [0, 1, 2].map((i) => R.prazoCiclo('2027-01', i, 3));
    expect(p[2]).toBe('2027-01-29');
    expect(p[0] < p[1] && p[1] < p[2]).toBe(true);
  });
});
