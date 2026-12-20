// Fase 4 · Conteúdo mensal (vídeos do Google Drive), roteiros, comentários e aprovações.
import { lerJwt } from '../cripto.js';
import { eq, rotaAdmin, rotaCliente, rotaLogado } from '../base.js';
import { erro, json, lerCorpoBinario } from '../http.js';
import { baixarArquivo, consultar, enviarArquivo, gravar, removerArquivo, rpc } from '../supabase.js';
import { ErroValidacao, tipoDeImagem, v } from '../validacao.js';
import { clienteDaRequisicao } from './operacao.js';

const FORMATOS = ['reels', 'carrossel', 'estatico', 'stories', 'outro'];
const STATUS = ['pendente', 'ajustes', 'aprovado'];

const ID_DRIVE = /^[A-Za-z0-9_-]{20,100}$/;
const DOCS = { document: 'documento', presentation: 'apresentacao', spreadsheets: 'planilha' };

// Lê qualquer link do Google Drive/Docs e guarda só o necessário: o ID, o tipo e a resourcekey
// (links antigos do Drive só abrem com ela — sem ela o Google responde "página não encontrada").
//   arquivo:  drive.google.com/file/d/ID/view, open?id=ID, uc?id=ID, thumbnail?id=ID, ou só o ID
//   pasta:    drive.google.com/drive/folders/ID (carrossel com várias imagens)
//   docs:     docs.google.com/document|presentation|spreadsheets/d/ID
export function lerLinkDrive(valor) {
  const vazio = { drive_file_id: null, drive_resource_key: null, drive_tipo: 'arquivo' };
  if (valor === undefined || valor === null || String(valor).trim() === '') return vazio;
  const t = String(valor).trim();
  if (ID_DRIVE.test(t)) return { ...vazio, drive_file_id: t };
  let u;
  try {
    u = new URL(t);
  } catch {
    throw new ErroValidacao('link_drive', 'Link do Google Drive inválido.');
  }
  if (u.protocol !== 'https:' || !/^(drive|docs)\.google\.com$/.test(u.hostname)) {
    throw new ErroValidacao('link_drive', 'Use um link do Google Drive (drive.google.com ou docs.google.com).');
  }
  let id = null;
  let tipo = 'arquivo';
  const pasta = u.pathname.match(/\/folders\/([A-Za-z0-9_-]{20,100})/);
  const doc = u.pathname.match(/^\/(document|presentation|spreadsheets)\/(?:u\/\d+\/)?d\/([A-Za-z0-9_-]{20,100})/);
  if (pasta) {
    id = pasta[1];
    tipo = 'pasta';
  } else if (doc) {
    id = doc[2];
    tipo = DOCS[doc[1]];
  } else {
    id = u.pathname.match(/\/file\/(?:u\/\d+\/)?d\/([A-Za-z0-9_-]{20,100})/)?.[1] || u.searchParams.get('id');
  }
  if (!id || !ID_DRIVE.test(id)) throw new ErroValidacao('link_drive', 'Não encontrei o arquivo neste link do Drive.');
  const rk = u.searchParams.get('resourcekey');
  return { drive_file_id: id, drive_resource_key: rk && /^[A-Za-z0-9_-]{1,120}$/.test(rk) ? rk : null, drive_tipo: tipo };
}

// Compatibilidade: só o ID.
export function idDoDrive(valor) {
  return lerLinkDrive(valor).drive_file_id;
}

// Link de volta (para o formulário de edição).
export function linkDoDrive({ drive_file_id: id, drive_resource_key: rk, drive_tipo: tipo }) {
  if (!id) return '';
  const chave = rk ? `?resourcekey=${rk}` : '';
  if (tipo === 'pasta') return `https://drive.google.com/drive/folders/${id}${chave}`;
  const docs = Object.entries(DOCS).find(([, t]) => t === tipo)?.[0];
  if (docs) return `https://docs.google.com/${docs}/d/${id}/edit`;
  return `https://drive.google.com/file/d/${id}/view${chave}`;
}

// Miniatura pública do Google (a mesma que o Drive mostra na lista). Só existe para arquivos com
// "Qualquer pessoa com o link"; para arquivo restrito o Google devolve uma página de login (HTML).
export async function miniaturaDrive({ drive_file_id: id, drive_resource_key: rk }, largura = 800) {
  const alvo = `https://drive.google.com/thumbnail?id=${encodeURIComponent(id)}&sz=w${largura}${rk ? `&resourcekey=${encodeURIComponent(rk)}` : ''}`;
  const cache = globalThis.caches?.default;
  const chave = `https://cache.painel-id.invalid/drive/${id}/${rk || '-'}/${largura}`;
  const guardado = cache ? await cache.match(chave).catch(() => null) : null;
  if (guardado) return new Uint8Array(await guardado.arrayBuffer());
  let r;
  try {
    r = await fetch(alvo, { redirect: 'follow', headers: { accept: 'image/*' } });
  } catch {
    return null;
  }
  const tipo = r.headers.get('content-type') || '';
  if (!r.ok || !tipo.startsWith('image/') || Number(r.headers.get('content-length') || 0) > 4 * 1024 * 1024) {
    await r.body?.cancel();
    return null;
  }
  const bytes = new Uint8Array(await r.arrayBuffer());
  if (bytes.byteLength > 4 * 1024 * 1024 || !tipoDeImagem(bytes)) return null;
  if (cache) {
    await cache
      .put(chave, new Response(bytes, { headers: { 'content-type': tipo, 'cache-control': 'public, max-age=21600' } }))
      .catch(() => {});
  }
  return bytes;
}

const CAPA_MAX = 2 * 1024 * 1024;
const ARQUIVO_MAX = 10 * 1024 * 1024;
const aleatorio = () => [...crypto.getRandomValues(new Uint8Array(8))].map((b) => b.toString(16).padStart(2, '0')).join('');
const cabecalhosArquivo = (tipo, extra = {}) => ({
  'content-type': tipo,
  'x-content-type-options': 'nosniff',
  'content-security-policy': "default-src 'none'; sandbox",
  ...extra,
});

const CONFIG = {
  conteudo: {
    tabela: 'conteudos',
    campos: 'id,cliente_id,mes,data_prevista,titulo,legenda,drive_file_id,drive_resource_key,drive_tipo,capa_path,capa_pos,formato,status,versao,criado_em,atualizado_em',
    // O caminho interno do arquivo não sai da /api: o painel só precisa saber se há capa própria.
    publico: ({ capa_path, ...i }) => ({ ...i, capa_propria: Boolean(capa_path), link_drive: linkDoDrive(i) }),
    versoes: 'conteudo_versoes',
    notas: 'conteudo_notas_internas',
    chave: 'conteudo_id',
    dados(corpo, parcial) {
      const d = {};
      const tem = (k) => !parcial || Object.prototype.hasOwnProperty.call(corpo, k);
      if (tem('titulo')) d.titulo = v.texto('titulo', corpo.titulo, { obrigatorio: true, max: 200, rotulo: 'o título' });
      if (tem('legenda')) d.legenda = v.texto('legenda', corpo.legenda, { max: 2200, multilinha: true, rotulo: 'a legenda' });
      if (tem('link_drive')) Object.assign(d, lerLinkDrive(corpo.link_drive));
      if (tem('capa_pos')) d.capa_pos = v.inteiro('capa_pos', corpo.capa_pos ?? 50, { min: 0, max: 100, obrigatorio: true, rotulo: 'o enquadramento' });
      if (tem('mes')) d.mes = v.mes('mes', corpo.mes);
      if (tem('data_prevista')) d.data_prevista = v.data('data_prevista', corpo.data_prevista, { rotulo: 'a data de publicação' });
      if (tem('formato')) d.formato = v.opcao('formato', corpo.formato || 'reels', FORMATOS, { rotulo: 'o formato' });
      return d;
    },
    ordem: 'data_prevista.asc.nullslast,criado_em.asc',
  },
  roteiro: {
    tabela: 'roteiros',
    campos: 'id,cliente_id,titulo,objetivo,texto,data_prevista,arquivo_path,arquivo_nome,status,versao,criado_em,atualizado_em',
    publico: ({ arquivo_path, ...i }) => ({ ...i, tem_arquivo: Boolean(arquivo_path) }),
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
    return json(200, { itens: itens.map(c.publico) });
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
      item: c.publico(itens[0]),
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
    return json(201, { item: c.publico(r), aviso: await avisoDoDrive(tipo, r) });
  }, { limite: 120 * 1024 });

  const editar = rotaAdmin(async ({ env, token, params, corpo }) => {
    const id = v.uuid('id', params.id);
    const dados = c.dados(corpo, true);
    if (!Object.keys(dados).length) return erro(400, 'validacao', 'Nada para alterar.');
    const r = await gravar(env, token, `${c.tabela}?id=${eq(id)}&select=${c.campos}`, 'PATCH', dados);
    if (!r?.length) return erro(404, 'nao_encontrado', 'Item não encontrado.');
    return json(200, { item: c.publico(r[0]), aviso: 'link_drive' in dados || 'drive_file_id' in dados ? await avisoDoDrive(tipo, r[0]) : null });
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

// Ao salvar, confere se o Google libera o arquivo para quem tem o link. Não bloqueia: só avisa.
async function avisoDoDrive(tipo, item) {
  if (tipo !== 'conteudo' || !item?.drive_file_id || item.drive_tipo === 'pasta') return null;
  const ok = await miniaturaDrive(item, 200);
  return ok
    ? null
    : 'Salvo. Mas o Google não liberou a prévia deste arquivo: confira no Drive se está em Compartilhar → “Qualquer pessoa com o link” → Leitor. Vídeos recém-enviados podem levar alguns minutos para ganhar capa.';
}

// ------------------------------------------------------------------ capas dos posts
// GET: capa própria (se houver) ou a miniatura do Drive. Quem lê é decidido pela RLS do item.
export const verCapa = rotaLogado(async ({ env, token, params, url }) => {
  const id = v.uuid('id', params.id);
  const itens = await consultar(env, token, `conteudos?select=cliente_id,capa_path,drive_file_id,drive_resource_key,drive_tipo&id=${eq(id)}`);
  const item = itens?.[0];
  if (!item) return erro(404, 'nao_encontrado', 'Capa não encontrada.');
  let bytes = null;
  if (item.capa_path && url.searchParams.get('origem') !== 'drive') bytes = await baixarArquivo(env, token, 'capas', item.capa_path);
  if (!bytes && item.drive_file_id && item.drive_tipo !== 'pasta') {
    bytes = await miniaturaDrive(item, url.searchParams.get('tamanho') === 'grande' ? 1600 : 640);
  }
  const imagem = bytes && tipoDeImagem(bytes);
  if (!imagem) return erro(404, 'nao_encontrado', 'Capa não encontrada.');
  // O endereço muda quando a capa muda (?v=), então o navegador pode guardar por um dia.
  return new Response(bytes, { headers: cabecalhosArquivo(imagem.tipo, { 'cache-control': 'private, max-age=86400', 'content-disposition': 'inline' }) });
});

export const enviarCapa = rotaAdmin(
  async ({ env, token, params, request }) => {
    const id = v.uuid('id', params.id);
    const { bytes, erro: e } = await lerCorpoBinario(request, CAPA_MAX);
    if (e === 'corpo_grande') return erro(413, 'corpo_grande', 'A capa pode ter no máximo 2 MB.');
    if (e) return erro(400, 'vazio', 'Selecione uma imagem.');
    const imagem = tipoDeImagem(bytes);
    if (!imagem) return erro(415, 'formato', 'Use PNG, JPG ou WebP.');
    const atual = await consultar(env, token, `conteudos?select=id,cliente_id,capa_path&id=${eq(id)}`);
    if (!atual?.length) return erro(404, 'nao_encontrado', 'Post não encontrado.');
    const pos = v.inteiro('capa_pos', new URL(request.url).searchParams.get('pos') ?? 50, { min: 0, max: 100, obrigatorio: true });
    const caminho = `${atual[0].cliente_id}/capa-${aleatorio()}.${imagem.ext}`;
    await enviarArquivo(env, token, 'capas', caminho, bytes, imagem.tipo);
    try {
      await gravar(env, token, `conteudos?id=${eq(id)}&select=id`, 'PATCH', { capa_path: caminho, capa_pos: pos });
    } catch (falha) {
      await removerArquivo(env, token, 'capas', caminho);
      throw falha;
    }
    if (atual[0].capa_path) await removerArquivo(env, token, 'capas', atual[0].capa_path);
    return json(200, { ok: true });
  },
  { binario: true }
);

export const removerCapa = rotaAdmin(async ({ env, token, params }) => {
  const id = v.uuid('id', params.id);
  const atual = await consultar(env, token, `conteudos?select=id,capa_path&id=${eq(id)}`);
  if (!atual?.length) return erro(404, 'nao_encontrado', 'Post não encontrado.');
  await gravar(env, token, `conteudos?id=${eq(id)}&select=id`, 'PATCH', { capa_path: null, capa_pos: 50 });
  if (atual[0].capa_path) await removerArquivo(env, token, 'capas', atual[0].capa_path);
  return json(200, { ok: true });
});

// ------------------------------------------------------------------ arquivo original do roteiro
// O texto já foi extraído no navegador e salvo no roteiro; aqui fica só o arquivo, para baixar.
const TIPOS_ROTEIRO = {
  pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  txt: 'text/plain',
  md: 'text/markdown',
};

export function tipoDeRoteiro(bytes, nome) {
  const ext = String(nome || '').toLowerCase().split('.').pop();
  if (bytes.length > 4 && bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46) return { ext: 'pdf', tipo: TIPOS_ROTEIRO.pdf };
  if (ext === 'docx' && bytes.length > 4 && bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04) return { ext: 'docx', tipo: TIPOS_ROTEIRO.docx };
  if (ext === 'txt' || ext === 'md') {
    if (bytes.includes(0)) return null;
    try {
      new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    } catch {
      return null;
    }
    return { ext, tipo: TIPOS_ROTEIRO[ext] };
  }
  return null;
}

export const enviarArquivoRoteiro = rotaAdmin(
  async ({ env, token, params, request }) => {
    const id = v.uuid('id', params.id);
    let nome = '';
    try {
      nome = decodeURIComponent(request.headers.get('x-nome-arquivo') || '');
    } catch {
      nome = '';
    }
    nome = nome.replace(/[\u0000-\u001f\u007f/\\]/g, '').trim().slice(0, 200) || 'roteiro';
    const { bytes, erro: e } = await lerCorpoBinario(request, ARQUIVO_MAX);
    if (e === 'corpo_grande') return erro(413, 'corpo_grande', 'O arquivo pode ter no máximo 10 MB.');
    if (e) return erro(400, 'vazio', 'Selecione um arquivo.');
    const tipo = tipoDeRoteiro(bytes, nome);
    if (!tipo) return erro(415, 'formato', 'Use PDF, DOCX, TXT ou MD.');
    const atual = await consultar(env, token, `roteiros?select=id,cliente_id,arquivo_path&id=${eq(id)}`);
    if (!atual?.length) return erro(404, 'nao_encontrado', 'Roteiro não encontrado.');
    const caminho = `${atual[0].cliente_id}/roteiro-${aleatorio()}.${tipo.ext}`;
    await enviarArquivo(env, token, 'roteiros', caminho, bytes, tipo.tipo);
    try {
      await gravar(env, token, `roteiros?id=${eq(id)}&select=id`, 'PATCH', { arquivo_path: caminho, arquivo_nome: nome });
    } catch (falha) {
      await removerArquivo(env, token, 'roteiros', caminho);
      throw falha;
    }
    if (atual[0].arquivo_path) await removerArquivo(env, token, 'roteiros', atual[0].arquivo_path);
    return json(200, { ok: true });
  },
  { binario: true }
);

export const baixarArquivoRoteiro = rotaLogado(async ({ env, token, params }) => {
  const id = v.uuid('id', params.id);
  const r = await consultar(env, token, `roteiros?select=arquivo_path,arquivo_nome&id=${eq(id)}`);
  const caminho = r?.[0]?.arquivo_path;
  if (!caminho) return erro(404, 'nao_encontrado', 'Arquivo não encontrado.');
  const bytes = await baixarArquivo(env, token, 'roteiros', caminho);
  const tipo = bytes && tipoDeRoteiro(bytes, caminho);
  if (!tipo) return erro(404, 'nao_encontrado', 'Arquivo não encontrado.');
  const nome = (r[0].arquivo_nome || `roteiro.${tipo.ext}`).replace(/["\r\n]/g, '');
  const ascii = nome.normalize('NFD').replace(/[^\x20-\x7e]/g, '').replace(/[;\\]/g, '') || `roteiro.${tipo.ext}`;
  return new Response(bytes, {
    headers: cabecalhosArquivo(tipo.tipo === 'text/plain' || tipo.tipo === 'text/markdown' ? `${tipo.tipo}; charset=utf-8` : tipo.tipo, {
      'cache-control': 'private, no-store',
      'content-disposition': `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(nome)}`,
    }),
  });
});

export const removerArquivoRoteiro = rotaAdmin(async ({ env, token, params }) => {
  const id = v.uuid('id', params.id);
  const atual = await consultar(env, token, `roteiros?select=id,arquivo_path&id=${eq(id)}`);
  if (!atual?.length) return erro(404, 'nao_encontrado', 'Roteiro não encontrado.');
  await gravar(env, token, `roteiros?id=${eq(id)}&select=id`, 'PATCH', { arquivo_path: null, arquivo_nome: null });
  if (atual[0].arquivo_path) await removerArquivo(env, token, 'roteiros', atual[0].arquivo_path);
  return json(200, { ok: true });
});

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
