// Fase 5 e 6 · Métricas, notificações, privacidade (LGPD) e exportação.
import { eq, rotaAdmin, rotaLogado, rotaPropria } from '../base.js';
import { erro, json } from '../http.js';
import { consultar, gravar, rpc } from '../supabase.js';
import { v } from '../validacao.js';
import { clienteDaRequisicao } from './operacao.js';

export const INDICADORES = ['seguidores', 'alcance', 'impressoes', 'visualizacoes', 'interacoes', 'curtidas', 'comentarios', 'compartilhamentos', 'salvamentos'];

// ------------------------------------------------------------------ métricas (entrada manual; sem dados fictícios)
export const listarMetricas = rotaLogado(async (ctx) => {
  const cliente = clienteDaRequisicao(ctx);
  const itens = await consultar(ctx.env, ctx.token, `metricas?select=id,mes,${INDICADORES.join(',')},origem,atualizado_em&cliente_id=${eq(cliente)}&order=mes.asc&limit=240`);
  return json(200, { metricas: itens });
});

export const salvarMetricas = rotaAdmin(async ({ env, token, corpo }) => {
  const cliente_id = v.uuid('cliente_id', corpo.cliente_id);
  const mes = v.mes('mes', corpo.mes);
  const dados = {};
  for (const k of INDICADORES) dados[k] = v.inteiro(k, corpo[k], { min: 0, max: 2_000_000_000, rotulo: k });
  if (INDICADORES.every((k) => dados[k] === null)) return erro(400, 'validacao', 'Preencha pelo menos um indicador.');
  // Números vindos de um arquivo gerado por IA (revisados pela equipe antes de salvar) ficam marcados.
  dados.origem = corpo.origem === 'arquivo_ia' ? 'arquivo_ia' : 'manual';
  const filtro = `cliente_id=${eq(cliente_id)}&mes=eq.${mes}`;
  let r = await gravar(env, token, `metricas?${filtro}&select=id,mes`, 'PATCH', dados);
  if (!r?.length) r = await gravar(env, token, 'metricas?select=id,mes', 'POST', { ...dados, cliente_id, mes });
  return json(200, { metrica: r[0] });
});

export const excluirMetricas = rotaAdmin(async ({ env, token, params }) => {
  const id = v.uuid('id', params.id);
  const r = await gravar(env, token, `metricas?id=${eq(id)}&select=id`, 'DELETE');
  if (!r?.length) return erro(404, 'nao_encontrado', 'Registro não encontrado.');
  return json(200, { ok: true });
});

// ------------------------------------------------------------------ notificações
export const listarNotificacoes = rotaPropria(async ({ env, token, url }) => {
  await rpc(env, token, 'gerar_lembretes').catch(() => null); // idempotente; falha não impede a lista
  const apenasNaoLidas = url.searchParams.get('nao_lidas') === '1';
  const lista = await consultar(env, token, `notificacoes?select=id,tipo,titulo,link,criado_em,lida_em${apenasNaoLidas ? '&lida_em=is.null' : ''}&order=criado_em.desc&limit=100`);
  return json(200, { notificacoes: lista, nao_lidas: lista.filter((n) => !n.lida_em).length });
});

// Leve, para o sino (consulta a cada 60 s com a aba visível).
export const contarNotificacoes = rotaPropria(async ({ env, token }) => {
  const lista = await consultar(env, token, 'notificacoes?select=id&lida_em=is.null&limit=100');
  return json(200, { nao_lidas: lista.length });
});

export const marcarLidas = rotaPropria(async ({ env, token, corpo }) => {
  let ids = null;
  if (corpo.ids !== undefined) {
    if (!Array.isArray(corpo.ids) || corpo.ids.length > 100) return erro(400, 'validacao', 'Lista inválida.');
    ids = corpo.ids.map((x) => v.uuid('ids', x));
  }
  const n = await rpc(env, token, 'marcar_notificacoes_lidas', { p_ids: ids });
  return json(200, { marcadas: n });
});

// ------------------------------------------------------------------ privacidade (titular)
const TIPOS_CONSENTIMENTO = ['politica_privacidade', 'cookies_essenciais', 'conteudo_terceiros'];
export const VERSAO_POLITICA = '2026-12';

export const minhaPrivacidade = rotaPropria(async ({ env, token }) => {
  const [consentimentos, solicitacoes] = await Promise.all([
    consultar(env, token, 'consentimentos?select=tipo,aceito,versao,criado_em&order=criado_em.desc&limit=50'),
    consultar(env, token, 'solicitacoes_titular?select=id,tipo,descricao,status,resposta,criado_em,respondido_em&order=criado_em.desc&limit=50'),
  ]);
  return json(200, { consentimentos, solicitacoes, versao_politica: VERSAO_POLITICA });
});

export const registrarConsentimento = rotaPropria(async ({ env, token, corpo }) => {
  const tipo = v.opcao('tipo', corpo.tipo, TIPOS_CONSENTIMENTO);
  const aceito = v.booleano('aceito', corpo.aceito);
  await gravar(env, token, 'consentimentos?select=tipo', 'POST', { tipo, aceito, versao: VERSAO_POLITICA });
  return json(201, { ok: true });
});

export const criarSolicitacao = rotaPropria(async ({ env, token, corpo }) => {
  const tipo = v.opcao('tipo', corpo.tipo, ['correcao', 'exclusao', 'acesso'], { rotulo: 'o tipo' });
  const descricao = v.texto('descricao', corpo.descricao, { obrigatorio: true, max: 2000, multilinha: true, rotulo: 'a descrição' });
  if (!(await rpc(env, token, 'registrar_acao', { p_acao: 'solicitacao_titular', p_limite: 10, p_janela_segundos: 86400 }))) {
    return erro(429, 'limite', 'Muitas solicitações hoje. Aguarde a resposta da equipe.');
  }
  const r = await gravar(env, token, 'solicitacoes_titular?select=id,status,criado_em', 'POST', { tipo, descricao }, { umObjeto: true });
  return json(201, { solicitacao: r });
});

export const solicitacoesEquipe = rotaAdmin(async ({ env, token }) => {
  return json(200, { solicitacoes: (await rpc(env, token, 'solicitacoes_para_equipe')) || [] });
});

export const responderSolicitacao = rotaAdmin(async ({ env, token, params, corpo }) => {
  const id = v.uuid('id', params.id);
  const status = v.opcao('status', corpo.status, ['aberta', 'em_analise', 'concluida'], { rotulo: 'o status' });
  const resposta = v.texto('resposta', corpo.resposta, { max: 2000, multilinha: true, rotulo: 'a resposta' });
  await rpc(env, token, 'responder_solicitacao', { p_id: id, p_status: status, p_resposta: resposta || '' });
  return json(200, { ok: true });
});

// Exportação (JSON) dos dados de um cliente. Cliente: os próprios; admin: o escolhido.
export const exportarDados = rotaLogado(async (ctx) => {
  const cliente = clienteDaRequisicao(ctx);
  const dados = await rpc(ctx.env, ctx.token, 'exportar_dados_cliente', { p_cliente_id: cliente });
  if (!dados) return erro(404, 'nao_encontrado', 'Nada para exportar.');
  const dia = new Date().toISOString().slice(0, 10);
  return new Response(JSON.stringify(dados, null, 2), {
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'content-disposition': `attachment; filename="dados-${dia}.json"`,
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
    },
  });
});
