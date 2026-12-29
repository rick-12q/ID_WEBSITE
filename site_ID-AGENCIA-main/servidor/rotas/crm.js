// CRM ID · funil de vendas, follow-up, carteira e Jornada ID. Só a equipe ID (admin).
// As automações vêm de src/painel/crm/regras.js — as mesmas que a tela usa para mostrar a prévia.
// Cada gravação confere a versão do lead: se outra pessoa salvou antes, nada é sobrescrito (409).
import * as R from '../../src/painel/crm/regras.js';
import { eq, rotaAdmin } from '../base.js';
import { erro, json, lerCorpoBinario } from '../http.js';
import { baixarArquivo, consultar, enviarArquivo, gravar, removerArquivo } from '../supabase.js';
import { ErroValidacao, tipoDeImagem, v } from '../validacao.js';

const IDS_ETAPAS = R.ETAPAS.map((e) => e.id);
const IDS_RESP = R.RESPONSAVEIS.map((r) => r.id);
const IDS_CS = ['onboarding', 'ativo', 'conversa', 'renovado', 'upgrade', 'churn'];
const CAMPOS_LEAD = '*';
const aleatorio = () => [...crypto.getRandomValues(new Uint8Array(8))].map((b) => b.toString(16).padStart(2, '0')).join('');

const dinheiro = (campo, valor) => {
  if (valor === undefined || valor === null || valor === '') return null;
  const n = typeof valor === 'number' ? valor : Number(String(valor).replace(/[R$\s.]/g, '').replace(',', '.'));
  if (!Number.isFinite(n) || n < 0 || n >= 10_000_000) throw new ErroValidacao(campo, 'Valor inválido.');
  return Math.round(n * 100) / 100;
};
const whatsapp = (valor) => {
  if (!valor) return null;
  let d = String(valor).replace(/\D/g, '');
  if (d.startsWith('55') && d.length > 11) d = d.slice(2);
  if (d.length < 8 || d.length > 13) throw new ErroValidacao('whatsapp', 'WhatsApp inválido.');
  return d;
};
// Checklists do CS: { chave: { feito, data, prazo } } (ciclo: { 'AAAA-MM': { chave: {...} } })
function checklist(campo, obj, profundidade) {
  if (obj === null || typeof obj !== 'object' || Array.isArray(obj)) throw new ErroValidacao(campo, 'Checklist inválido.');
  const saida = {};
  for (const [k, val] of Object.entries(obj).slice(0, 40)) {
    if (!/^[a-z0-9-]{1,40}$|^\d{4}-\d{2}$/.test(k)) continue;
    if (profundidade > 1) {
      saida[k] = checklist(campo, val, profundidade - 1);
      continue;
    }
    if (!val || typeof val !== 'object') continue;
    saida[k] = { feito: val.feito === true, data: v.data(campo, val.data), prazo: v.data(campo, val.prazo) };
  }
  return saida;
}

// Campos que a tela pode mandar. Tudo é opcional: só vai o que mudou.
export function limparCampos(corpo) {
  const c = {};
  const tem = (k) => Object.prototype.hasOwnProperty.call(corpo, k);
  const texto = (k, max, rotulo, multilinha) => tem(k) && (c[k] = v.texto(k, corpo[k], { max, rotulo, multilinha }));
  texto('empresa', 200, 'a empresa');
  texto('contato', 200, 'o contato');
  texto('segmento', 100, 'o segmento');
  if (tem('whatsapp')) c.whatsapp = whatsapp(corpo.whatsapp);
  if (tem('instagram')) c.instagram = v.instagram('instagram', corpo.instagram);
  if (tem('email')) c.email = v.email('email', corpo.email);
  texto('origem', 60, 'a origem');
  texto('indicado_por', 200, 'quem indicou');
  texto('servico', 100, 'o serviço');
  if (tem('valor_mensal')) c.valor_mensal = dinheiro('valor_mensal', corpo.valor_mensal);
  if (tem('responsavel')) c.responsavel = v.opcao('responsavel', corpo.responsavel, IDS_RESP, { rotulo: 'o responsável' });
  if (tem('etapa')) c.etapa = v.opcao('etapa', corpo.etapa, IDS_ETAPAS, { rotulo: 'a etapa' });
  if (tem('proximo_followup')) c.proximo_followup = v.data('proximo_followup', corpo.proximo_followup, { rotulo: 'o próximo follow-up' });
  if (tem('cad_modo')) c.cad_modo = v.opcao('cad_modo', corpo.cad_modo, Object.keys(R.MODOS_CADENCIA), { rotulo: 'a cadência' });
  if (tem('cad_inicio')) c.cad_inicio = v.data('cad_inicio', corpo.cad_inicio, { rotulo: 'o início da cadência' });
  texto('observacoes', 20000, 'as observações', true);
  if (tem('cs_etapa')) c.cs_etapa = v.opcao('cs_etapa', corpo.cs_etapa, IDS_CS, { rotulo: 'a etapa no CS' });
  if (tem('cs_servico')) c.cs_servico = v.opcao('cs_servico', corpo.cs_servico, Object.keys(R.CS_SERVICOS), { obrigatorio: false, rotulo: 'o serviço' });
  texto('cs_plano', 100, 'o plano');
  for (const k of ['cs_inicio', 'cs_renovacao', 'cs_ultima_indicacao', 'cs_proximo_passo_em']) if (tem(k)) c[k] = v.data(k, corpo[k]);
  if (tem('cs_valor_proposto')) c.cs_valor_proposto = dinheiro('cs_valor_proposto', corpo.cs_valor_proposto);
  texto('cs_proximo_passo', 300, 'o próximo passo');
  if (tem('cs_pausado')) c.cs_pausado = v.booleano('cs_pausado', corpo.cs_pausado);
  if (tem('cs_motivo_churn')) c.cs_motivo_churn = v.opcao('cs_motivo_churn', corpo.cs_motivo_churn, Object.keys(R.MOTIVOS_CHURN), { obrigatorio: false, rotulo: 'o motivo' });
  if (tem('cs_implantacao')) c.cs_implantacao = checklist('cs_implantacao', corpo.cs_implantacao, 1);
  if (tem('cs_ciclo')) c.cs_ciclo = checklist('cs_ciclo', corpo.cs_ciclo, 2);
  return c;
}

// Quem está usando (para "quem falou" e responsável padrão)
export function pessoaDe(nome) {
  const n = String(nome || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  if (/\bisa(bela)?\b/.test(n)) return 'isa';
  if (/\b(duda|eduarda)\b/.test(n)) return 'duda';
  return 'equipe';
}

async function carregarLead(env, token, id) {
  const r = await consultar(env, token, `crm_leads?select=${CAMPOS_LEAD}&id=${eq(id)}`);
  return r?.[0] || null;
}

// Grava com trava de versão. Sem linha de volta = alguém salvou antes.
async function salvarComVersao(env, token, lead, campos) {
  if (!Object.keys(campos).length) return lead;
  const r = await gravar(env, token, `crm_leads?id=${eq(lead.id)}&versao=${eq(lead.versao)}&select=${CAMPOS_LEAD}`, 'PATCH', campos);
  return r?.[0] || null;
}
const conflito = (atual) =>
  erro(409, 'conflito', 'Outra pessoa salvou este lead enquanto você editava. Os dados foram atualizados: confira e salve de novo.', { lead: atual });

async function registrarHistorico(env, token, lead_id, texto, por, dia = R.hoje()) {
  await gravar(env, token, 'crm_contatos?select=id', 'POST', { lead_id, dia, texto: texto.slice(0, 5000), por, sistema: true });
}
async function registrarLog(env, token, lead_id, log) {
  if (log) await gravar(env, token, 'crm_etapas_log?select=id', 'POST', { lead_id, ...log });
}

// ------------------------------------------------------------------ leitura
export const listar = rotaAdmin(async ({ env, token, situacao }) => {
  const desde = R.somarDias(R.hoje(), -400);
  const [leads, contatos, log] = await Promise.all([
    consultar(env, token, `crm_leads?select=${CAMPOS_LEAD}&order=empresa.asc.nullslast&limit=5000`),
    consultar(env, token, `crm_contatos?select=id,lead_id,dia,texto,por,resposta,sistema,print_path,criado_em,editado_em&order=dia.desc,criado_em.desc&limit=8000`),
    consultar(env, token, `crm_etapas_log?select=lead_id,funil,de,para,dia&dia=gte.${desde}&order=dia.desc&limit=8000`),
  ]);
  return json(200, {
    leads,
    contatos: contatos.map(({ print_path, ...c }) => ({ ...c, tem_print: Boolean(print_path) })),
    log,
    eu: pessoaDe(situacao?.nome),
    hoje: R.hoje(),
  });
});

// ------------------------------------------------------------------ leads
export const criar = rotaAdmin(async ({ env, token, corpo, situacao }) => {
  const campos = limparCampos(corpo);
  if (!campos.empresa && !campos.contato) throw new ErroValidacao('empresa', 'Preencha a empresa ou a pessoa de contato.');
  const etapa = campos.etapa || 'lead';
  delete campos.etapa;
  if (!campos.responsavel) campos.responsavel = pessoaDe(situacao?.nome);
  let lead = await gravar(env, token, `crm_leads?select=${CAMPOS_LEAD}`, 'POST', { ...campos, etapa: 'lead' }, { umObjeto: true });
  if (etapa !== 'lead') {
    const m = R.mudarEtapa(lead, etapa);
    lead = (await salvarComVersao(env, token, lead, m.campos)) || lead;
    await registrarLog(env, token, lead.id, m.log);
  }
  return json(201, { lead });
});

export const editar = rotaAdmin(async ({ env, token, params, corpo, situacao }) => {
  const id = v.uuid('id', params.id);
  const versao = v.inteiro('versao', corpo.versao, { min: 1, obrigatorio: true });
  const atual = await carregarLead(env, token, id);
  if (!atual) return erro(404, 'nao_encontrado', 'Lead não encontrado.');
  if (atual.versao !== versao) return conflito(atual);
  const pedido = limparCampos(corpo.campos || {});
  const por = pessoaDe(situacao?.nome);
  const dia = R.hoje();
  let campos = { ...pedido };
  const historicos = [];
  let log = null;
  let logCs = null;
  let aviso = null;

  // Etapa de venda: aplica as automações (regras 1 a 6 e 12)
  if (pedido.etapa && pedido.etapa !== atual.etapa) {
    delete campos.etapa;
    const m = R.mudarEtapa({ ...atual, ...campos }, pedido.etapa, dia);
    campos = { ...campos, ...m.campos };
    log = m.log;
    if (m.cs) aviso = `${R.nomeLead(atual)} entrou na Jornada ID, em Onboarding no CS.`;
  } else delete campos.etapa;

  // Cadência trocada ou desligada na ficha
  if ('cad_modo' in pedido && pedido.cad_modo !== atual.cad_modo) {
    const l = { ...atual, ...campos };
    if (pedido.cad_modo === 'off') Object.assign(campos, { cad_estado: 'parada', cad_trilha: null });
    else if (R.emAberto(l) && l.etapa !== 'lead') {
      const trilha = R.trilhaDe(l, l.etapa);
      Object.assign(campos, { cad_trilha: trilha, cad_inicio: dia, cad_passo: 0, cad_estado: 'ativa', proximo_followup: R.dataDoPasso(trilha, dia, 0) });
    }
  }
  // Mudar o início da cadência recalcula o próximo passo
  if (pedido.cad_inicio && pedido.cad_inicio !== atual.cad_inicio) {
    const l = { ...atual, ...campos };
    if (l.cad_trilha && l.cad_estado === 'ativa') campos.proximo_followup = R.dataDoPasso(l.cad_trilha, pedido.cad_inicio, l.cad_passo);
  }
  if (campos.proximo_followup) campos.proximo_followup = R.diaUtil(campos.proximo_followup);

  // Etapa no CS (regra 16: linha no histórico)
  if (pedido.cs_etapa && pedido.cs_etapa !== atual.cs_etapa) {
    const m = R.mudarEtapaCs(atual, pedido.cs_etapa, dia);
    campos = { ...campos, ...m.campos };
    if (m.historico) historicos.push(m.historico);
    logCs = m.log;
    if (pedido.cs_etapa === 'churn' && !campos.cs_motivo_churn && !atual.cs_motivo_churn) throw new ErroValidacao('cs_motivo_churn', 'Escolha o motivo do churn.');
    if (pedido.cs_etapa === 'renovado' || pedido.cs_etapa === 'upgrade') {
      campos.cs_valor_proposto = null;
      const de = R.moeda(atual.valor_mensal);
      const para = R.moeda(campos.valor_mensal ?? atual.valor_mensal);
      historicos.push(`renova em ${R.dataBr(campos.cs_renovacao || atual.cs_renovacao) || 'data a definir'}, de ${de} para ${para}`);
    }
  } else if (pedido.cs_etapa === atual.cs_etapa) delete campos.cs_etapa;

  // Regra 13: implantação completa → Ativo
  const etapaCs = campos.cs_etapa || atual.cs_etapa;
  if (pedido.cs_implantacao && etapaCs === 'onboarding' && R.implantacaoCompleta(pedido.cs_implantacao) && !R.implantacaoCompleta(atual.cs_implantacao)) {
    const m = R.mudarEtapaCs({ ...atual, cs_etapa: 'onboarding' }, 'ativo', dia);
    campos = { ...campos, ...m.campos };
    historicos.push(m.historico);
    logCs = m.log;
    aviso = 'Implantação concluída: cliente movido para Ativo.';
  }
  const nota = v.texto('nota', corpo.nota, { max: 2000, rotulo: 'a observação', multilinha: true });
  if (nota) historicos.push(nota);

  const lead = await salvarComVersao(env, token, atual, campos);
  if (!lead) return conflito(await carregarLead(env, token, id));
  await registrarLog(env, token, id, log);
  await registrarLog(env, token, id, logCs);
  if (historicos.length) await registrarHistorico(env, token, id, historicos.join(' · '), por, dia);
  return json(200, { lead, aviso });
});

export const excluir = rotaAdmin(async ({ env, token, params }) => {
  const id = v.uuid('id', params.id);
  const prints = await consultar(env, token, `crm_contatos?select=print_path&lead_id=${eq(id)}&print_path=not.is.null`);
  const r = await gravar(env, token, `crm_leads?id=${eq(id)}&select=id`, 'DELETE');
  if (!r?.length) return erro(404, 'nao_encontrado', 'Lead não encontrado.');
  for (const p of prints) await removerArquivo(env, token, 'crm-prints', p.print_path).catch(() => {});
  return json(200, { ok: true });
});

// ------------------------------------------------------------------ contatos
export const registrar = rotaAdmin(async ({ env, token, params, corpo, situacao }) => {
  const id = v.uuid('id', params.id);
  const dia = v.data('dia', corpo.dia, { obrigatorio: true, rotulo: 'o dia do contato' });
  if (dia > R.hoje()) throw new ErroValidacao('dia', 'O dia do contato não pode estar no futuro.');
  const texto = v.texto('texto', corpo.texto, { obrigatorio: true, max: 5000, rotulo: 'o que aconteceu', multilinha: true });
  const por = v.opcao('por', corpo.por || pessoaDe(situacao?.nome), IDS_RESP, { rotulo: 'quem falou' });
  const resposta = v.opcao('resposta', corpo.resposta || 'nao', Object.keys(R.RESPOSTAS), { rotulo: 'a resposta' });
  const etapa = corpo.etapa ? v.opcao('etapa', corpo.etapa, IDS_ETAPAS, { rotulo: 'a etapa' }) : undefined;
  const dados = { dia, resposta, etapa };
  if ('proximo_followup' in corpo) dados.proximo_followup = v.data('proximo_followup', corpo.proximo_followup, { rotulo: 'o próximo follow-up' });

  // As regras partem do estado mais recente; se outra pessoa salvou no meio, tenta de novo uma vez.
  for (let tentativa = 0; tentativa < 2; tentativa += 1) {
    const atual = await carregarLead(env, token, id);
    if (!atual) return erro(404, 'nao_encontrado', 'Lead não encontrado.');
    const r = R.registrarContato(atual, dados);
    const lead = await salvarComVersao(env, token, atual, r.campos);
    if (!lead) continue;
    const contato = await gravar(env, token, 'crm_contatos?select=id,lead_id,dia,texto,por,resposta,sistema,criado_em', 'POST', { lead_id: id, dia, texto, por, resposta }, { umObjeto: true });
    await registrarLog(env, token, id, r.log);
    const aviso = r.aviso || (r.cs ? `${R.nomeLead(atual)} entrou na Jornada ID, em Onboarding no CS.` : lead.proximo_followup ? `Follow-up marcado para ${R.dataBr(lead.proximo_followup)}${R.passoAtual(lead) ? ` · ${R.passoAtual(lead).rotulo}` : ''}` : 'Contato registrado.');
    return json(201, { lead, contato: { ...contato, tem_print: false }, aviso });
  }
  return conflito(await carregarLead(env, token, id));
});

// Editar um contato antigo não mexe no próximo follow-up
export const editarContato = rotaAdmin(async ({ env, token, params, corpo }) => {
  const id = v.uuid('id', params.id);
  const c = { editado_em: new Date().toISOString() };
  if ('dia' in corpo) {
    c.dia = v.data('dia', corpo.dia, { obrigatorio: true, rotulo: 'o dia' });
    if (c.dia > R.hoje()) throw new ErroValidacao('dia', 'O dia do contato não pode estar no futuro.');
  }
  if ('texto' in corpo) c.texto = v.texto('texto', corpo.texto, { obrigatorio: true, max: 5000, rotulo: 'o texto', multilinha: true });
  if ('por' in corpo) c.por = v.opcao('por', corpo.por, IDS_RESP, { rotulo: 'quem falou' });
  if ('resposta' in corpo) c.resposta = v.opcao('resposta', corpo.resposta, Object.keys(R.RESPOSTAS), { rotulo: 'a resposta' });
  const r = await gravar(env, token, `crm_contatos?id=${eq(id)}&sistema=is.false&select=id,lead_id,dia,texto,por,resposta,sistema,print_path,criado_em,editado_em`, 'PATCH', c);
  if (!r?.length) return erro(404, 'nao_encontrado', 'Contato não encontrado.');
  const { print_path, ...contato } = r[0];
  return json(200, { contato: { ...contato, tem_print: Boolean(print_path) } });
});

export const excluirContato = rotaAdmin(async ({ env, token, params }) => {
  const id = v.uuid('id', params.id);
  const r = await gravar(env, token, `crm_contatos?id=${eq(id)}&select=id,print_path`, 'DELETE');
  if (!r?.length) return erro(404, 'nao_encontrado', 'Contato não encontrado.');
  if (r[0].print_path) await removerArquivo(env, token, 'crm-prints', r[0].print_path).catch(() => {});
  return json(200, { ok: true });
});

// Print da conversa: a imagem já chega reduzida pelo navegador (até 1600 px, JPEG)
export const enviarPrint = rotaAdmin(
  async ({ env, token, params, request }) => {
    const id = v.uuid('id', params.id);
    const { bytes, erro: e } = await lerCorpoBinario(request, 1536 * 1024);
    if (e === 'corpo_grande') return erro(413, 'corpo_grande', 'O print pode ter no máximo 1,5 MB.');
    if (e) return erro(400, 'vazio', 'Selecione uma imagem.');
    const imagem = tipoDeImagem(bytes);
    if (!imagem) return erro(415, 'formato', 'Use PNG, JPG ou WebP.');
    const atual = await consultar(env, token, `crm_contatos?select=id,lead_id,print_path&id=${eq(id)}`);
    if (!atual?.length) return erro(404, 'nao_encontrado', 'Contato não encontrado.');
    const caminho = `${atual[0].lead_id}/print-${aleatorio()}.${imagem.ext}`;
    await enviarArquivo(env, token, 'crm-prints', caminho, bytes, imagem.tipo);
    try {
      await gravar(env, token, `crm_contatos?id=${eq(id)}&select=id`, 'PATCH', { print_path: caminho });
    } catch (falha) {
      await removerArquivo(env, token, 'crm-prints', caminho);
      throw falha;
    }
    if (atual[0].print_path) await removerArquivo(env, token, 'crm-prints', atual[0].print_path).catch(() => {});
    return json(200, { ok: true });
  },
  { binario: true }
);

export const verPrint = rotaAdmin(async ({ env, token, params }) => {
  const id = v.uuid('id', params.id);
  const r = await consultar(env, token, `crm_contatos?select=print_path&id=${eq(id)}`);
  const caminho = r?.[0]?.print_path;
  const bytes = caminho && (await baixarArquivo(env, token, 'crm-prints', caminho));
  const imagem = bytes && tipoDeImagem(bytes);
  if (!imagem) return erro(404, 'nao_encontrado', 'Print não encontrado.');
  return new Response(bytes, {
    headers: {
      'content-type': imagem.tipo,
      'cache-control': 'private, max-age=86400',
      'x-content-type-options': 'nosniff',
      'content-security-policy': "default-src 'none'; sandbox",
    },
  });
});
