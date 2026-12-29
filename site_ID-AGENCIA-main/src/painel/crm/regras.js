// Regras do CRM ID: listas, cadências, prazos e as automações.
// Módulo puro (sem React, sem rede): a /api aplica estas regras ao gravar e a tela usa as mesmas
// funções para mostrar o que vai acontecer antes de salvar. Datas sempre AAAA-MM-DD.

export const ETAPAS = [
  { id: 'lead', nome: 'Novo lead', cor: '#8A9199' },
  { id: 'contato', nome: 'Primeiro contato', cor: '#3D6FA3' },
  { id: 'reuniao', nome: 'Reunião / diagnóstico', cor: '#7B5EA7' },
  { id: 'proposta', nome: 'Proposta enviada', cor: '#C9772B' },
  { id: 'negociacao', nome: 'Negociação', cor: '#C7A22B' },
  { id: 'ganho', nome: 'Ganho · vai para o CS', cor: '#4F7A3F' },
  { id: 'perdido', nome: 'Perdido / pausado', cor: '#B9BEC3' },
];
export const ETAPA = Object.fromEntries(ETAPAS.map((e) => [e.id, e]));

export const RESPONSAVEIS = [
  { id: 'isa', nome: 'Isa', cor: '#3D6FA3' },
  { id: 'duda', nome: 'Duda', cor: '#566746' },
  { id: 'socias', nome: 'Isa e Duda', cor: 'linear-gradient(90deg, #3D6FA3 50%, #566746 50%)' },
  { id: 'equipe', nome: 'Equipe', cor: '#8A9199' },
];
export const RESPONSAVEL = Object.fromEntries(RESPONSAVEIS.map((r) => [r.id, r]));

export const SEGMENTOS = ['Arquitetura', 'Arquitetura e Interiores', 'Construção Civil', 'Educação', 'Estética / Beleza', 'Gastronomia', 'Marcenaria', 'Medicina', 'Móveis e Decoração', 'Móveis Planejados', 'Saúde e Bem-estar', 'Tecnologia', 'Varejo', 'Eventos', 'Fotografia'];
export const ORIGENS = ['Prospecção ativa', 'Indicação', 'Reativação', 'Black Friday', 'Instagram (inbound)', 'WhatsApp', 'Evento / networking', 'Site / Google', 'Ex-cliente', 'Outro'];
export const SERVICOS = ['Social Media', 'Social Media 360', 'Plano Presença', 'Plano Conexão', 'Plano Autoridade', 'Consultoria ID', 'Diagnóstico ID', 'Videomaker', 'Storymaker', 'Tráfego pago', 'Identidade visual', 'Construção de sites'];

export const RESPOSTAS = {
  nao: 'Não respondeu · seguir a cadência',
  ok: 'Respondeu e já retornei',
  espera: 'Respondeu · preciso retornar',
};

// Cadências fixas. d = dias a partir do início (D+N). Passo no fim de semana vai para segunda.
export const CADENCIAS = {
  fria: {
    nome: 'Base fria',
    passos: [
      { d: 0, texto: '1ª mensagem com gancho e uma pergunta, sem pitch' },
      { d: 3, texto: '“Conseguiu ver? Se preferir, te explico por áudio em 1 minuto.”' },
      { d: 7, texto: 'Encerramento' },
    ],
  },
  reativacao: {
    nome: 'Reativação',
    passos: [
      { d: 0, texto: 'Reativação com gancho de mercado (notícia ou dado com fonte)' },
      { d: 3, texto: 'Áudio de 30 segundos retomando o assunto' },
      { d: 7, texto: 'Encerramento (“Vou parar de insistir pra não ser chata”)' },
    ],
  },
  proposta: {
    nome: 'Pós-proposta',
    passos: [
      { d: 0, texto: 'Proposta enviada, com validade de 7 dias' },
      { d: 1, texto: 'Case de um cliente parecido' },
      { d: 3, texto: 'Notícia ou dado do setor' },
      { d: 6, texto: '“A proposta vale até amanhã”' },
      { d: 7, texto: '“Começamos em [data]?”' },
      { d: 14, texto: 'Encerramento: a proposta venceu' },
    ],
  },
};
export const MODOS_CADENCIA = { auto: 'Automática', fria: 'Base fria', reativacao: 'Reativação', proposta: 'Pós-proposta', off: 'Sem cadência' };

// ------------------------------------------------------------------ CS · Jornada ID
export const CS_ETAPAS = [
  { id: 'onboarding', nome: 'Onboarding · 30 dias', cor: '#3D6FA3' },
  { id: 'ativo', nome: 'Ativo', cor: '#4F7A3F' },
  { id: 'renovacao60', nome: 'Renovação em até 60 dias', cor: '#C7A22B', calculada: true },
  { id: 'conversa', nome: 'Conversa de renovação, upgrade ou transição', cor: '#C9772B' },
  { id: 'renovado', nome: 'Renovado', cor: '#2F7D6B' },
  { id: 'upgrade', nome: 'Upgrade ou reajuste', cor: '#7B5EA7' },
  { id: 'churn', nome: 'Churn', cor: '#9A4B4B' },
];
export const CS_ETAPA = Object.fromEntries(CS_ETAPAS.map((e) => [e.id, e]));
export const CS_SERVICOS = { sm360: 'Social Media 360', sm: 'Social Media', consultoria: 'Consultoria ID', videos: 'Videomaker', outro: 'Outro' };
export const MOTIVOS_CHURN = { preco: 'Preço', resultado: 'Resultado', fornecedor: 'Troca de fornecedor', internalizou: 'Internalizou o serviço', fechou: 'Fechou ou pausou' };

// Implantação: prazos em dias úteis desde o início do contrato
export const IMPLANTACAO = [
  { id: 'contrato', nome: 'Contrato assinado', dias: 0 },
  { id: 'briefing', nome: 'Briefing respondido', dias: 2 },
  { id: 'perfil', nome: 'Análise de Perfil', dias: 5 },
  { id: 'diagnostico', nome: 'Diagnóstico ID', dias: 7 },
  { id: 'planejamento', nome: 'Planejamento + calendário', dias: 9 },
  { id: 'apresentacao', nome: 'Reunião de apresentação', dias: 10 },
];

// Ciclo do mês por serviço
export const CICLO = {
  sm360: ['Calendário aprovado', 'Roteiros e artes', 'Captação', 'Edição', 'Aprovação do cliente', 'Agendamentos', 'Relatório ID', 'Reunião de alinhamento', 'Calendário do próximo mês'],
  sm: ['Calendário aprovado', 'Revisar e aprovar o que a equipe produziu', 'Agendamentos', 'Relatório ID', 'Reunião de alinhamento', 'Calendário do próximo mês'],
  consultoria: ['Entregar calendário, roteiros e stories', 'Análise de conteúdo', 'Puxar o relatório', 'Reunião mensal', 'Reavaliar e liberar o próximo mês'],
  videos: ['Roteiros', 'Captação', 'Edição', 'Aprovação do cliente', 'Postagens e stories', 'Acompanhar o tráfego pago', 'Relatório ID', 'Reunião de alinhamento'],
  outro: ['Entregas do mês', 'Relatório ID', 'Reunião de alinhamento'],
};
export const chaveEtapa = (nome) =>
  nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);

// ------------------------------------------------------------------ datas
export function hoje() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}
const emData = (iso) => new Date(`${iso}T12:00:00Z`);
const paraIso = (d) => d.toISOString().slice(0, 10);
export function somarDias(iso, n) {
  const d = emData(iso);
  d.setUTCDate(d.getUTCDate() + n);
  return paraIso(d);
}
export function somarMeses(iso, n) {
  const d = emData(iso);
  const dia = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + n);
  const ultimo = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(dia, ultimo));
  return paraIso(d);
}
export const diaDaSemana = (iso) => emData(iso).getUTCDay();
// Sábado e domingo passam para a segunda-feira
export function diaUtil(iso) {
  const s = diaDaSemana(iso);
  return s === 6 ? somarDias(iso, 2) : s === 0 ? somarDias(iso, 1) : iso;
}
export function somarDiasUteis(iso, n) {
  let d = diaUtil(iso);
  let faltam = n;
  while (faltam > 0) {
    d = somarDias(d, 1);
    if (diaDaSemana(d) !== 0 && diaDaSemana(d) !== 6) faltam -= 1;
  }
  return d;
}
export const diferencaDias = (de, ate) => Math.round((emData(ate) - emData(de)) / 86400000);
export function diasUteisDoMes(mes) {
  const lista = [];
  for (let d = `${mes}-01`; d.slice(0, 7) === mes; d = somarDias(d, 1)) if (diaDaSemana(d) !== 0 && diaDaSemana(d) !== 6) lista.push(d);
  return lista;
}

// ------------------------------------------------------------------ cadência
export function trilhaAutomatica(lead, etapa = lead.etapa) {
  if (etapa === 'proposta' || etapa === 'negociacao') return 'proposta';
  const o = String(lead.origem || '').toLowerCase();
  if (o.includes('reativa') || o.includes('black') || o.includes('ex-cliente')) return 'reativacao';
  return 'fria';
}
export const trilhaDe = (lead, etapa) => (lead.cad_modo && lead.cad_modo !== 'auto' ? (lead.cad_modo === 'off' ? null : lead.cad_modo) : trilhaAutomatica(lead, etapa));
export const dataDoPasso = (trilha, inicio, passo) => {
  const p = CADENCIAS[trilha]?.passos[passo];
  return p && inicio ? diaUtil(somarDias(inicio, p.d)) : null;
};
export function passoAtual(lead) {
  if (!lead.cad_trilha || lead.cad_estado !== 'ativa') return null;
  const p = CADENCIAS[lead.cad_trilha]?.passos[lead.cad_passo];
  return p ? { ...p, indice: lead.cad_passo, rotulo: `D+${p.d}`, data: dataDoPasso(lead.cad_trilha, lead.cad_inicio, lead.cad_passo) } : null;
}
function iniciarCadencia(lead, etapa, dia) {
  const trilha = trilhaDe(lead, etapa);
  if (!trilha) return { cad_trilha: null, cad_estado: 'parada', cad_passo: 0 };
  return { cad_trilha: trilha, cad_inicio: dia, cad_passo: 0, cad_estado: 'ativa', proximo_followup: dataDoPasso(trilha, dia, 0) };
}

// ------------------------------------------------------------------ automações de venda
// Regras 1 a 6, 10 e 12: devolve só os campos que mudam + o que registrar.
export function mudarEtapa(lead, para, dia = hoje()) {
  const de = lead.etapa;
  if (!ETAPA[para] || para === de) return { campos: {}, log: null, cs: false };
  const c = { etapa: para, etapa_em: dia };
  if (de === 'lead' && !lead.primeiro_contato_em) c.primeiro_contato_em = dia; // regra 2
  if (para === 'ganho') c.ganho_em = dia; // regra 3
  if (de === 'perdido') c.voltou_em = dia; // regra 4
  if (para === 'perdido') {
    c.perdido_em = dia;
    c.cad_estado = 'parada';
    c.aguardando_desde = null;
  }
  if (para === 'contato' && de === 'lead') Object.assign(c, iniciarCadencia(lead, para, dia)); // regra 5
  if (para === 'proposta' || para === 'negociacao') {
    // Proposta → Negociação continua no Pós-proposta que já estava rodando
    const continua = lead.cad_trilha === 'proposta' && (lead.cad_estado === 'ativa' || lead.cad_estado === 'pausada') && (de === 'proposta' || de === 'negociacao');
    if (!continua) Object.assign(c, iniciarCadencia(lead, para, dia)); // regra 6
  }
  let cs = false;
  if (para === 'ganho' && !lead.cs_etapa) {
    Object.assign(c, inicioCs(lead, dia)); // regra 12
    c.cad_estado = 'parada';
    c.proximo_followup = null;
    cs = true;
  }
  return { campos: c, log: { funil: 'vendas', de, para, dia }, cs };
}

export function inicioCs(lead, dia = hoje()) {
  return {
    cs_etapa: 'onboarding',
    cs_etapa_em: dia,
    cs_inicio: dia,
    cs_renovacao: somarMeses(dia, 6),
    cs_servico: lead.cs_servico || servicoCs(lead.servico),
    cs_implantacao: { contrato: { feito: true, data: dia, prazo: dia } },
    cs_proximo_passo: 'Enviar boas-vindas e briefing',
    cs_proximo_passo_em: dia,
  };
}
export function servicoCs(servico) {
  const s = String(servico || '').toLowerCase();
  if (s.includes('360')) return 'sm360';
  if (s.includes('social')) return 'sm';
  if (s.includes('consultoria')) return 'consultoria';
  if (s.includes('video') || s.includes('vídeo') || s.includes('story')) return 'videos';
  return 'outro';
}

// Regras 7 a 10: registrar um contato
export function registrarContato(lead, { dia = hoje(), resposta = 'nao', etapa, proximo_followup } = {}, agora = new Date().toISOString()) {
  const base = etapa && etapa !== lead.etapa ? mudarEtapa(lead, etapa, hoje()) : { campos: {}, log: null, cs: false };
  const l = { ...lead, ...base.campos };
  const c = { ...base.campos, ultimo_contato_em: !lead.ultimo_contato_em || dia > lead.ultimo_contato_em ? dia : lead.ultimo_contato_em };
  if (!lead.primeiro_contato_em && lead.etapa !== 'lead') c.primeiro_contato_em = dia;
  let aviso = null;
  if (resposta === 'nao') {
    c.aguardando_desde = null;
    if (l.cad_estado === 'ativa' && l.cad_trilha && !base.campos.cad_inicio) {
      const proximo = l.cad_passo + 1;
      const passos = CADENCIAS[l.cad_trilha].passos;
      if (proximo >= passos.length) {
        c.cad_estado = 'encerrada'; // regra 10
        c.proximo_followup = null;
        aviso = 'Cadência encerrada sem resposta. Que tal mover para Perdido?';
      } else {
        c.cad_passo = proximo; // regra 7
        c.proximo_followup = dataDoPasso(l.cad_trilha, l.cad_inicio, proximo);
      }
    }
  } else if (resposta === 'ok') {
    c.aguardando_desde = null;
    if (l.cad_estado === 'ativa') c.cad_estado = 'pausada'; // regra 8
  } else if (resposta === 'espera') {
    if (l.cad_estado === 'ativa') c.cad_estado = 'pausada';
    c.aguardando_desde = agora; // regra 9
    c.proximo_followup = hoje();
  }
  // Data escolhida à mão vale mais que a da cadência (null = "sem próximo passo")
  if (proximo_followup !== undefined && resposta !== 'espera') c.proximo_followup = proximo_followup ? diaUtil(proximo_followup) : null;
  if (c.proximo_followup) c.proximo_followup = diaUtil(c.proximo_followup); // regra 11
  return { campos: c, log: base.log, cs: base.cs, aviso };
}

// O que vai acontecer ao salvar (texto para a tela)
export function previaContato(lead, dados) {
  const r = registrarContato(lead, dados);
  const l = { ...lead, ...r.campos };
  if (r.aviso) return r.aviso;
  if (dados.resposta === 'espera') return 'O lead fica no topo do painel, em vermelho, até alguém registrar o retorno.';
  if (dados.resposta === 'ok' && !l.proximo_followup) return 'Cadência pausada. Sem próximo passo definido.';
  const p = passoAtual(l);
  if (!l.proximo_followup) return 'Sem próximo passo definido.';
  return `Próximo follow-up: ${dataBr(l.proximo_followup)}${p && p.data === l.proximo_followup ? ` · ${p.rotulo} · ${p.texto}` : ''}.`;
}

// ------------------------------------------------------------------ CS calculado
// Regras 14 e 15: a coluna "Renovação em até 60 dias" e a volta para Ativo são calculadas, não gravadas.
export function csEtapaVisivel(lead, dia = hoje()) {
  const e = lead.cs_etapa;
  if (!e) return null;
  if ((e === 'renovado' || e === 'upgrade') && lead.cs_etapa_em && diferencaDias(lead.cs_etapa_em, dia) > 30) return renovacaoProxima(lead, dia) ? 'renovacao60' : 'ativo';
  if ((e === 'ativo' || e === 'onboarding') && renovacaoProxima(lead, dia) && !lead.cs_pausado) return 'renovacao60';
  return e;
}
export const renovacaoProxima = (lead, dia = hoje()) => Boolean(lead.cs_renovacao) && diferencaDias(dia, lead.cs_renovacao) <= 60;

export function mudarEtapaCs(lead, para, dia = hoje()) {
  const de = lead.cs_etapa;
  if (!CS_ETAPA[para] || CS_ETAPA[para].calculada || para === de) return { campos: {}, historico: null };
  const c = { cs_etapa: para, cs_etapa_em: dia };
  if (para === 'churn') c.cs_churn_em = dia;
  return { campos: c, historico: `CS: ${CS_ETAPA[de]?.nome || 'sem etapa'} → ${CS_ETAPA[para].nome}`, log: { funil: 'cs', de, para, dia } };
}

// Regra 13: última etapa da implantação feita → Ativo
export function implantacaoCompleta(impl) {
  return IMPLANTACAO.every((p) => impl?.[p.id]?.feito);
}

// Prazos sugeridos (tracejados na tela quando não há prazo gravado)
export const prazoImplantacao = (lead, passo) => (lead.cs_inicio ? somarDiasUteis(lead.cs_inicio, passo.dias) : null);
export function prazoCiclo(mes, indice, total) {
  const dias = diasUteisDoMes(mes);
  if (!dias.length) return `${mes}-01`;
  return dias[Math.min(dias.length - 1, Math.max(0, Math.ceil(((indice + 1) / total) * dias.length) - 1))];
}
export function progressoJornada(lead, dia = hoje()) {
  if (!lead.cs_etapa || lead.cs_etapa === 'churn') return null;
  if (lead.cs_etapa === 'onboarding' && !implantacaoCompleta(lead.cs_implantacao)) {
    const feitos = IMPLANTACAO.filter((p) => lead.cs_implantacao?.[p.id]?.feito).length;
    const vencidas = IMPLANTACAO.filter((p) => !lead.cs_implantacao?.[p.id]?.feito && (lead.cs_implantacao?.[p.id]?.prazo || prazoImplantacao(lead, p)) < dia).length;
    const proximo = IMPLANTACAO.find((p) => !lead.cs_implantacao?.[p.id]?.feito);
    return { rotulo: `Implantação · ${feitos}/${IMPLANTACAO.length}`, feitos, total: IMPLANTACAO.length, vencidas, proximo: proximo?.nome };
  }
  const mes = dia.slice(0, 7);
  const etapas = CICLO[lead.cs_servico || 'outro'];
  const registro = lead.cs_ciclo?.[mes] || {};
  const feitos = etapas.filter((n) => registro[chaveEtapa(n)]?.feito).length;
  // Prazos de antes do início do contrato não contam como vencidos
  const vencidas = etapas.filter((n, i) => {
    const prazo = registro[chaveEtapa(n)]?.prazo || prazoCiclo(mes, i, etapas.length);
    return !registro[chaveEtapa(n)]?.feito && prazo < dia && (!lead.cs_inicio || prazo >= lead.cs_inicio);
  }).length;
  const proximo = etapas.find((n) => !registro[chaveEtapa(n)]?.feito);
  return { rotulo: `Ciclo de ${nomeMes(mes)} · ${feitos}/${etapas.length}`, feitos, total: etapas.length, vencidas, proximo };
}

// ------------------------------------------------------------------ etiquetas e filtros
export function dataBr(iso) {
  if (!iso) return '';
  return emData(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', timeZone: 'UTC' }).replace('.', '');
}
export function nomeMes(mes) {
  return emData(`${mes}-01`).toLocaleDateString('pt-BR', { month: 'long', timeZone: 'UTC' });
}
export function etiquetaFollowup(lead, dia = hoje()) {
  const f = lead.proximo_followup;
  if (!f) return null;
  const d = diferencaDias(dia, f);
  if (d < 0) return { texto: `atrasado ${-d}d`, tom: 'vermelho' };
  if (d === 0) return { texto: 'hoje', tom: 'amarelo' };
  if (d === 1) return { texto: 'amanhã', tom: 'neutro' };
  return { texto: dataBr(f), tom: 'neutro' };
}
export function etiquetaAguardando(lead, agora = Date.now()) {
  if (!lead.aguardando_desde) return null;
  const h = Math.max(0, Math.floor((agora - new Date(lead.aguardando_desde).getTime()) / 3600000));
  return { texto: `respondeu há ${h < 1 ? 'menos de 1' : h}h · retornar`, tom: h >= 24 ? 'vermelho' : 'amarelo' };
}
export function diasNaEtapa(lead, dia = hoje()) {
  return lead.etapa_em ? Math.max(0, diferencaDias(lead.etapa_em, dia)) : 0;
}
export function etiquetaEtapa(lead, dia = hoje()) {
  const n = diasNaEtapa(lead, dia);
  return { texto: `há ${n}d nesta etapa`, tom: n > 14 ? 'vermelho' : n > 7 ? 'amarelo' : 'neutro' };
}
export function etiquetaRenovacao(lead, dia = hoje()) {
  if (!lead.cs_renovacao) return { texto: 'sem data', tom: 'neutro' };
  const d = diferencaDias(dia, lead.cs_renovacao);
  if (d < 0) return { texto: `venceu há ${-d}d`, tom: 'vermelho' };
  if (d <= 15) return { texto: `renova em ${d}d`, tom: 'vermelho' };
  if (d <= 60) return { texto: `renova em ${d}d`, tom: 'amarelo' };
  return { texto: dataBr(lead.cs_renovacao), tom: 'neutro' };
}
export const emAberto = (l) => l.etapa !== 'ganho' && l.etapa !== 'perdido';
export const parado = (l, dia = hoje()) => emAberto(l) && diasNaEtapa(l, dia) > 7;
export const nomeLead = (l) => l.empresa || l.contato || 'Sem nome';

// Filtro por pessoa: quem escolhe Isa ou Duda também vê "Isa e Duda" e "Equipe"
export function daPessoa(responsavel, filtro) {
  if (!filtro || filtro === 'todos') return true;
  if (filtro === 'isa' || filtro === 'duda') return responsavel === filtro || responsavel === 'socias' || responsavel === 'equipe';
  return responsavel === filtro;
}

// ------------------------------------------------------------------ indicadores do período
export function inicioPeriodo(periodo, dia = hoje()) {
  if (periodo === 'semana') return somarDias(dia, -((diaDaSemana(dia) + 6) % 7));
  if (periodo === 'mes') return `${dia.slice(0, 7)}-01`;
  return somarDias(dia, -29);
}
export function indicadores(leads, contatos, log, periodo, dia = hoje()) {
  const de = inicioPeriodo(periodo, dia);
  const no = (d) => d && d >= de && d <= dia;
  const ids = new Set(leads.map((l) => l.id));
  const entrou = (para) => new Set(log.filter((x) => x.funil === 'vendas' && x.para === para && no(x.dia) && ids.has(x.lead_id)).map((x) => x.lead_id)).size;
  const saiuDe = (de2) => new Set(log.filter((x) => x.funil === 'vendas' && x.de === de2 && no(x.dia) && ids.has(x.lead_id)).map((x) => x.lead_id)).size;
  const doPeriodo = contatos.filter((c) => !c.sistema && no(c.dia) && ids.has(c.lead_id));
  const novos = leads.filter((l) => no(l.primeiro_contato_em));
  return {
    novos: novos.length,
    followups: Math.max(0, doPeriodo.length - novos.length),
    responderam: new Set(doPeriodo.filter((c) => c.resposta === 'ok' || c.resposta === 'espera').map((c) => c.lead_id)).size,
    reunioes: entrou('reuniao'),
    propostas: entrou('proposta'),
    fechados: entrou('ganho'),
    voltaram: saiuDe('perdido'),
    perdidos: entrou('perdido'),
  };
}

export const moeda = (n) => (Number(n) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
