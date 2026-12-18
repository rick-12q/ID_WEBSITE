// Fase 4 · Conteúdo mensal (vídeos do Google Drive), roteiros, comentários e aprovações.
import { lerJwt } from '../cripto.js';
import { eq, rotaAdmin, rotaCliente, rotaLogado } from '../base.js';
import { erro, json } from '../http.js';
import { consultar, gravar, rpc } from '../supabase.js';
import { ErroValidacao, v } from '../validacao.js';
import { clienteDaRequisicao } from './operacao.js';

const FORMATOS = ['reels', 'carrossel', 'estatico', 'stories', 'outro'];
const STATUS = ['pendente', 'ajustes', 'aprovado'];

// Aceita link do Drive (file/d/ID, open?id=ID, uc?id=ID) ou o próprio ID. Guarda só o ID.
export function idDoDrive(valor) {
  if (valor === undefined || valor === null || String(valor).trim() === '') return null;
  const t = String(valor).trim();
  let id = null;
  if (/^[A-Za-z0-9_-]{20,100}$/.test(t)) id = t;
  else {
    let u;
    try {
      u = new URL(t);
    } catch {
      throw new ErroValidacao('link_drive', 'Link do Google Drive inválido.');
    }
    if (!/^(drive|docs)\.google\.com$/.test(u.hostname)) throw new ErroValidacao('link_drive', 'Use um link do Google Drive (drive.google.com).');
    id = u.pathname.match(/\/file\/d\/([A-Za-z0-9_-]{20,100})/)?.[1] || u.searchParams.get('id');
  }
  if (!id || !/^[A-Za-z0-9_-]{20,100}$/.test(id)) throw new ErroValidacao('link_drive', 'Não encontrei o arquivo neste link do Drive.');
  return id;
}

const CONFIG = {
  conteudo: {
    tabela: 'conteudos',
    campos: 'id,cliente_id,mes,data_prevista,titulo,legenda,drive_file_id,formato,status,versao,criado_em,atualizado_em',
    versoes: 'conteudo_versoes',
    notas: 'conteudo_notas_internas',
    chave: 'conteudo_id',
    dados(corpo, parcial) {
      const d = {};
      const tem = (k) => !parcial || Object.prototype.hasOwnProperty.call(corpo, k);
      if (tem('titulo')) d.titulo = v.texto('titulo', corpo.titulo, { obrigatorio: true, max: 200, rotulo: 'o título' });
      if (tem('legenda')) d.legenda = v.texto('legenda', corpo.legenda, { max: 2200, multilinha: true, rotulo: 'a legenda' });
      if (tem('link_drive')) d.drive_file_id = idDoDrive(corpo.link_drive);
      if (tem('mes')) d.mes = v.mes('mes', corpo.mes);
      if (tem('data_prevista')) d.data_prevista = v.data('data_prevista', corpo.data_prevista, { rotulo: 'a data de publicação' });
      if (tem('formato')) d.formato = v.opcao('formato', corpo.formato || 'reels', FORMATOS, { rotulo: 'o formato' });
      return d;
    },
    ordem: 'data_prevista.asc.nullslast,criado_em.asc',
  },
  roteiro: {
    tabela: 'roteiros',
    campos: 'id,cliente_id,titulo,objetivo,texto,data_prevista,status,versao,criado_em,atualizado_em',
    versoes: 'roteiro_versoes',
    notas: 'roteiro_notas_internas',
    chave: 'roteiro_id',
    dados(corpo, parcial) {
      const d = {};
      const tem = (k) => !parcial || Object.prototype.hasOwnProperty.call(corpo, k);
      if (tem('titulo')) d.titulo = v.texto('titulo', corpo.titulo, { obrigatorio: true, max: 200, rotulo: 'o título' });
      if (tem('objetivo')) d.objetivo = v.texto('objetivo', corpo.objetivo, { max: 2000, multilinha: true, rotulo: 'o objetivo' });
      if (tem('texto')) d.texto = v.texto('texto', corpo.texto, { obrigatorio: true, max: 50000, multilinha: true, rotulo: 'o roteiro' });
      if (tem('data_prevista')) d.data_prevista = v.data('data_prevista', corpo.data_prevista, { rotulo: 'a data prevista' });
      return d;
    },
    ordem: 'criado_em.desc',
  },
};

async function nomesDaEquipe(env, token, situacao) {
  if (situacao.papel !== 'admin') return null;
  const p = await consultar(env, token, 'perfis?select=user_id,nome,papel');
  return new Map(p.map((x) => [x.user_id, x]));
}

function autorDe(autorId, nomes, situacao, eu) {
  if (nomes) {
    const p = nomes.get(autorId);
    return { autor: p?.nome || (p?.papel === 'admin' ? 'Equipe ID' : 'Cliente'), da_equipe: p?.papel === 'admin' };
  }
  // Cliente: só ele e a equipe comentam nos itens dele.
  return autorId === eu ? { autor: situacao.nome || 'Você', da_equipe: false } : { autor: 'Equipe ID', da_equipe: true };
}

export function rotasDe(tipo) {
  const c = CONFIG[tipo];

  const listar = rotaLogado(async (ctx) => {
    const { env, token, url } = ctx;
    const cliente = clienteDaRequisicao(ctx);
    let filtro = `cliente_id=${eq(cliente)}`;
    const mes = url.searchParams.get('mes');
    if (mes && tipo === 'conteudo') filtro += `&mes=eq.${v.mes('mes', mes)}`;
    const status = url.searchParams.get('status');
    if (status) filtro += `&status=eq.${v.opcao('status', status, STATUS)}`;
    const itens = await consultar(env, token, `${c.tabela}?select=${c.campos}&${filtro}&order=${c.ordem}&limit=500`);
    return json(200, { itens });
  });

  const obter = rotaLogado(async ({ env, token, params, situacao, data }) => {
    const id = v.uuid('id', params.id);
    const itens = await consultar(env, token, `${c.tabela}?select=${c.campos}&id=${eq(id)}`);
    if (!itens?.length) return erro(404, 'nao_encontrado', 'Item não encontrado.');
    const admin = situacao.papel === 'admin';
    const [comentarios, versoes, avaliacoes, notas, nomes] = await Promise.all([
      consultar(env, token, `comentarios?select=id,autor_id,texto,criado_em&${c.chave}=${eq(id)}&order=criado_em.asc&limit=500`),
      consultar(env, token, `${c.versoes}?select=*&${c.chave}=${eq(id)}&order=versao.desc&limit=50`),
      consultar(env, token, `avaliacoes?select=id,versao,decisao,comentario,criado_em&${c.chave}=${eq(id)}&order=criado_em.desc&limit=100`),
      admin ? consultar(env, token, `${c.notas}?select=id,texto,autor_id,criado_em&${c.chave}=${eq(id)}&order=criado_em.asc`) : null,
      nomesDaEquipe(env, token, situacao),
    ]);
    const eu = lerJwt(data.sessao.at)?.sub;
    return json(200, {
      item: itens[0],
      comentarios: comentarios.map(({ autor_id, ...k }) => ({ ...k, ...autorDe(autor_id, nomes, situacao, eu), meu: autor_id === eu })),
      versoes,
      avaliacoes,
      notas: notas ? notas.map(({ autor_id, ...n }) => ({ ...n, autor: nomes.get(autor_id)?.nome || 'Equipe ID' })) : undefined,
    });
  });

  const criar = rotaAdmin(async ({ env, token, corpo }) => {
    const cliente_id = v.uuid('cliente_id', corpo.cliente_id);
    const dados = { ...c.dados(corpo, false), cliente_id };
    const r = await gravar(env, token, `${c.tabela}?select=${c.campos}`, 'POST', dados, { umObjeto: true });
    return json(201, { item: r });
  }, { limite: 120 * 1024 });

  const editar = rotaAdmin(async ({ env, token, params, corpo }) => {
    const id = v.uuid('id', params.id);
    const dados = c.dados(corpo, true);
    if (!Object.keys(dados).length) return erro(400, 'validacao', 'Nada para alterar.');
    const r = await gravar(env, token, `${c.tabela}?id=${eq(id)}&select=${c.campos}`, 'PATCH', dados);
    if (!r?.length) return erro(404, 'nao_encontrado', 'Item não encontrado.');
    return json(200, { item: r[0] });
  }, { limite: 120 * 1024 });

  const excluir = rotaAdmin(async ({ env, token, params }) => {
    const id = v.uuid('id', params.id);
    const r = await gravar(env, token, `${c.tabela}?id=${eq(id)}&select=id`, 'DELETE');
    if (!r?.length) return erro(404, 'nao_encontrado', 'Item não encontrado.');
    return json(200, { ok: true });
  });

  const avaliar = rotaCliente(async ({ env, token, params, corpo }) => {
    const id = v.uuid('id', params.id);
    const decisao = v.opcao('decisao', corpo.decisao, ['aprovado', 'ajustes'], { rotulo: 'a decisão' });
    const comentario = v.texto('comentario', corpo.comentario, { max: 5000, multilinha: true, rotulo: 'o comentário' });
    if (decisao === 'ajustes' && (!comentario || comentario.length < 3)) {
      return erro(400, 'comentario_obrigatorio', 'Explique o ajuste em um comentário.', { campo: 'comentario' });
    }
    await rpc(env, token, 'avaliar_item', { p_tipo: tipo, p_id: id, p_decisao: decisao, p_comentario: comentario || '' });
    return json(200, { status: decisao });
  });

  const comentar = rotaLogado(async ({ env, token, params, corpo }) => {
    const id = v.uuid('id', params.id);
    const texto = v.texto('texto', corpo.texto, { obrigatorio: true, max: 5000, multilinha: true, rotulo: 'o comentário' });
    // O cliente_id vem do próprio item (lido com a RLS de quem comenta); o gatilho do banco confere de novo.
    const item = await consultar(env, token, `${c.tabela}?select=cliente_id&id=${eq(id)}`);
    if (!item?.length) return erro(404, 'nao_encontrado', 'Item não encontrado.');
    const r = await gravar(env, token, 'comentarios?select=id,texto,criado_em', 'POST', { cliente_id: item[0].cliente_id, [c.chave]: id, texto }, { umObjeto: true });
    return json(201, { comentario: r });
  });

  const anotar = rotaAdmin(async ({ env, token, params, corpo }) => {
    const id = v.uuid('id', params.id);
    const texto = v.texto('texto', corpo.texto, { obrigatorio: true, max: 5000, multilinha: true, rotulo: 'a nota' });
    const r = await gravar(env, token, `${c.notas}?select=id,texto,criado_em`, 'POST', { [c.chave]: id, texto }, { umObjeto: true });
    return json(201, { nota: r });
  });

  return { listar, obter, criar, editar, excluir, avaliar, comentar, anotar };
}

// Visão geral de aprovações da equipe (todos os clientes).
export const aprovacoesEquipe = rotaAdmin(async ({ env, token, url }) => {
  const tipo = v.opcao('tipo', url.searchParams.get('tipo') || 'conteudo', ['conteudo', 'roteiro']);
  const status = v.opcao('status', url.searchParams.get('status') || 'pendente', STATUS);
  const c = CONFIG[tipo];
  const [itens, clientes] = await Promise.all([
    consultar(env, token, `${c.tabela}?select=id,cliente_id,titulo,status,versao,atualizado_em${tipo === 'conteudo' ? ',mes,data_prevista,formato' : ',data_prevista'}&status=eq.${status}&order=atualizado_em.desc&limit=300`),
    consultar(env, token, 'clientes?select=id,nome_empresa,status'),
  ]);
  const nomes = new Map(clientes.map((x) => [x.id, x.nome_empresa]));
  return json(200, { itens: itens.map((i) => ({ ...i, nome_empresa: nomes.get(i.cliente_id) || '—' })) });
});
