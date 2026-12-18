// Fase 3 · Cronograma (atividades) e Estratégias (Brandbook e Diagnóstico ID).
import { eq, rotaAdmin, rotaLogado } from '../base.js';
import { erro, json } from '../http.js';
import { consultar, gravar, rpc } from '../supabase.js';
import { v } from '../validacao.js';

const CATEGORIAS = ['gravacao', 'reuniao', 'entrega', 'publicacao', 'aprovacao', 'revisao', 'outro'];
const STATUS_ATIVIDADE = ['a_fazer', 'em_andamento', 'concluida', 'cancelada'];
const TIPOS = ['brandbook', 'diagnostico'];
const CAMPOS_ATIVIDADE = 'id,cliente_id,titulo,descricao,data,horario,categoria,status,observacoes,criado_em,atualizado_em';
export const HTML_MAX = 1024 * 1024;

// Cliente: sempre o próprio (ignora o que vier na URL). Admin: o cliente informado.
export function clienteDaRequisicao({ situacao, url, corpo }, origem = 'url') {
  if (situacao.papel === 'cliente') return situacao.cliente_id;
  const bruto = origem === 'url' ? url.searchParams.get('cliente') : corpo?.cliente_id;
  return v.uuid('cliente', bruto);
}

// ------------------------------------------------------------------ cronograma
function dadosDaAtividade(corpo, { parcial = false } = {}) {
  const d = {};
  const tem = (k) => !parcial || Object.prototype.hasOwnProperty.call(corpo, k);
  if (tem('titulo')) d.titulo = v.texto('titulo', corpo.titulo, { obrigatorio: true, max: 200, rotulo: 'o título' });
  if (tem('descricao')) d.descricao = v.texto('descricao', corpo.descricao, { max: 5000, multilinha: true, rotulo: 'a descrição' });
  if (tem('data')) d.data = v.data('data', corpo.data, { obrigatorio: true });
  if (tem('horario')) d.horario = v.horario('horario', corpo.horario);
  if (tem('categoria')) d.categoria = v.opcao('categoria', corpo.categoria || 'outro', CATEGORIAS, { rotulo: 'a categoria' });
  if (tem('status')) d.status = v.opcao('status', corpo.status || 'a_fazer', STATUS_ATIVIDADE, { rotulo: 'o status' });
  if (tem('observacoes')) d.observacoes = v.texto('observacoes', corpo.observacoes, { max: 5000, multilinha: true, rotulo: 'as observações' });
  return d;
}

export const listarAtividades = rotaLogado(async (ctx) => {
  const { env, token, url } = ctx;
  const cliente = clienteDaRequisicao(ctx);
  const de = v.data('de', url.searchParams.get('de'));
  const ate = v.data('ate', url.searchParams.get('ate'));
  let filtro = `cliente_id=${eq(cliente)}`;
  if (de) filtro += `&data=gte.${de}`;
  if (ate) filtro += `&data=lte.${ate}`;
  const lista = await consultar(env, token, `atividades?select=${CAMPOS_ATIVIDADE}&${filtro}&order=data.asc,horario.asc.nullslast,criado_em.asc&limit=1000`);
  return json(200, { atividades: lista });
});

export const criarAtividade = rotaAdmin(async ({ env, token, corpo }) => {
  const cliente_id = v.uuid('cliente_id', corpo.cliente_id);
  const dados = { ...dadosDaAtividade(corpo), cliente_id };
  const criada = await gravar(env, token, `atividades?select=${CAMPOS_ATIVIDADE}`, 'POST', dados, { umObjeto: true });
  return json(201, { atividade: criada });
});

export const editarAtividade = rotaAdmin(async ({ env, token, params, corpo }) => {
  const id = v.uuid('id', params.id);
  const dados = dadosDaAtividade(corpo, { parcial: true });
  if (!Object.keys(dados).length) return erro(400, 'validacao', 'Nada para alterar.');
  const r = await gravar(env, token, `atividades?id=${eq(id)}&select=${CAMPOS_ATIVIDADE}`, 'PATCH', dados);
  if (!r?.length) return erro(404, 'nao_encontrado', 'Atividade não encontrada.');
  return json(200, { atividade: r[0] });
});

export const excluirAtividade = rotaAdmin(async ({ env, token, params }) => {
  const id = v.uuid('id', params.id);
  const r = await gravar(env, token, `atividades?id=${eq(id)}&select=id`, 'DELETE');
  if (!r?.length) return erro(404, 'nao_encontrado', 'Atividade não encontrada.');
  return json(200, { ok: true });
});

// ------------------------------------------------------------------ estratégias
export const listarEstrategias = rotaLogado(async (ctx) => {
  const { env, token, situacao } = ctx;
  const cliente = clienteDaRequisicao(ctx);
  const publicadas = await consultar(env, token, `estrategias?select=tipo,publicado,publicado_em,atualizado_em&cliente_id=${eq(cliente)}`);
  if (situacao.papel === 'cliente') {
    return json(200, { estrategias: publicadas.filter((e) => e.publicado).map(({ tipo, publicado_em }) => ({ tipo, publicado_em })) });
  }
  const rascunhos = await consultar(env, token, `estrategia_rascunhos?select=tipo,atualizado_em&cliente_id=${eq(cliente)}`);
  return json(200, {
    estrategias: TIPOS.map((tipo) => {
      const p = publicadas.find((x) => x.tipo === tipo);
      const r = rascunhos.find((x) => x.tipo === tipo);
      return {
        tipo,
        publicado: Boolean(p?.publicado),
        publicado_em: p?.publicado_em || null,
        tem_rascunho: Boolean(r),
        rascunho_atualizado_em: r?.atualizado_em || null,
        rascunho_pendente: Boolean(r && (!p?.publicado_em || new Date(r.atualizado_em) > new Date(p.publicado_em))),
      };
    }),
  });
});

// HTML para o visualizador. Cliente: só o publicado dele. Admin: rascunho ou publicado.
export const htmlEstrategia = rotaLogado(async (ctx) => {
  const { env, token, params, url, situacao } = ctx;
  const tipo = v.opcao('tipo', params.tipo, TIPOS);
  const cliente = clienteDaRequisicao(ctx);
  const fonte = situacao.papel === 'admin' ? v.opcao('fonte', url.searchParams.get('fonte') || 'publicado', ['rascunho', 'publicado']) : 'publicado';
  const caminho =
    fonte === 'rascunho'
      ? `estrategia_rascunhos?select=html,atualizado_em&cliente_id=${eq(cliente)}&tipo=${eq(tipo)}`
      : `estrategias?select=html,publicado_em&cliente_id=${eq(cliente)}&tipo=${eq(tipo)}&publicado=is.true`;
  const r = await consultar(env, token, caminho);
  if (!r?.length) return erro(404, 'nao_encontrado', fonte === 'rascunho' ? 'Ainda não há rascunho.' : 'Ainda não publicado.');
  return json(200, { html: r[0].html, data: r[0].publicado_em || r[0].atualizado_em });
});

export const salvarRascunho = rotaAdmin(
  async ({ env, token, params, corpo }) => {
    const tipo = v.opcao('tipo', params.tipo, TIPOS);
    const cliente_id = v.uuid('cliente_id', corpo.cliente_id);
    if (typeof corpo.html !== 'string' || !corpo.html.trim()) return erro(400, 'validacao', 'Cole o HTML antes de salvar.', { campo: 'html' });
    const html = corpo.html.replace(/\u0000/g, '');
    if (new TextEncoder().encode(html).byteLength > HTML_MAX) return erro(413, 'corpo_grande', 'O HTML pode ter no máximo 1 MB.');
    if (!/<[a-z!][\s\S]*>/i.test(html)) return erro(400, 'validacao', 'Isso não parece HTML. Cole o código completo gerado pela IA.', { campo: 'html' });
    const filtro = `cliente_id=${eq(cliente_id)}&tipo=${eq(tipo)}`;
    let r = await gravar(env, token, `estrategia_rascunhos?${filtro}&select=tipo,atualizado_em`, 'PATCH', { html });
    if (!r?.length) r = await gravar(env, token, 'estrategia_rascunhos?select=tipo,atualizado_em', 'POST', { cliente_id, tipo, html });
    return json(200, { rascunho: r[0] });
  },
  { limite: HTML_MAX + 64 * 1024 }
);

export const publicarEstrategia = rotaAdmin(async ({ env, token, params, corpo }) => {
  const tipo = v.opcao('tipo', params.tipo, TIPOS);
  const cliente_id = v.uuid('cliente_id', corpo.cliente_id);
  const quando = await rpc(env, token, 'publicar_estrategia', { p_cliente_id: cliente_id, p_tipo: tipo });
  return json(200, { publicado_em: quando });
});

export const despublicarEstrategia = rotaAdmin(async ({ env, token, params, corpo }) => {
  const tipo = v.opcao('tipo', params.tipo, TIPOS);
  const cliente_id = v.uuid('cliente_id', corpo.cliente_id);
  await rpc(env, token, 'despublicar_estrategia', { p_cliente_id: cliente_id, p_tipo: tipo });
  return json(200, { ok: true });
});

export const versoesEstrategia = rotaAdmin(async (ctx) => {
  const { env, token, params } = ctx;
  const tipo = v.opcao('tipo', params.tipo, TIPOS);
  const cliente = clienteDaRequisicao(ctx);
  const [versoes, admins] = await Promise.all([
    consultar(env, token, `estrategia_versoes?select=id,publicado_em,publicado_por&cliente_id=${eq(cliente)}&tipo=${eq(tipo)}&order=publicado_em.desc&limit=30`),
    consultar(env, token, 'perfis?select=user_id,nome&papel=eq.admin'),
  ]);
  const nomes = new Map(admins.map((a) => [a.user_id, a.nome]));
  return json(200, { versoes: versoes.map((x) => ({ id: x.id, publicado_em: x.publicado_em, autor: nomes.get(x.publicado_por) || 'Equipe ID' })) });
});

// Restaurar uma versão = copiar o HTML dela para o rascunho (a publicação continua sendo um passo à parte).
export const restaurarVersao = rotaAdmin(async ({ env, token, params }) => {
  const id = v.uuid('id', params.id);
  const r = await consultar(env, token, `estrategia_versoes?select=cliente_id,tipo,html&id=${eq(id)}`);
  if (!r?.length) return erro(404, 'nao_encontrado', 'Versão não encontrada.');
  const { cliente_id, tipo, html } = r[0];
  const filtro = `cliente_id=${eq(cliente_id)}&tipo=${eq(tipo)}`;
  let g = await gravar(env, token, `estrategia_rascunhos?${filtro}&select=tipo,atualizado_em`, 'PATCH', { html });
  if (!g?.length) g = await gravar(env, token, 'estrategia_rascunhos?select=tipo,atualizado_em', 'POST', { cliente_id, tipo, html });
  return json(200, { rascunho: g[0] });
});
