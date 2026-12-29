// Moldes das rotas de dados: autorização prévia, leitura do corpo e tradução dos erros do banco.
import { exigirAdmin, exigirSessao } from './autorizacao.js';
import { erro, lerCorpoJson } from './http.js';
import { ErroSupabase } from './supabase.js';
import { ErroValidacao } from './validacao.js';

// Erros levantados pelas funções do banco (raise exception '<codigo>') → mensagem para a tela.
const MENSAGENS_BANCO = {
  apenas_admin: [403, 'Ação exclusiva da equipe ID.'],
  cliente_com_dados: [409, 'Este cliente já tem dados ou acesso. Arquive em vez de excluir.'],
  cliente_indisponivel: [409, 'Cliente suspenso, arquivado ou inexistente.'],
  cliente_ja_tem_acesso: [409, 'Este cliente já tem um acesso.'],
  usuario_ja_vinculado: [409, 'Este e-mail já está vinculado a outro acesso.'],
  usuario_inexistente: [409, 'Usuário não encontrado.'],
  cliente_inexistente: [404, 'Cliente não encontrado.'],
  item_inexistente: [404, 'Item não encontrado.'],
  ja_avaliado: [409, 'Esta versão já foi avaliada. Aguarde uma nova versão.'],
  comentario_obrigatorio: [400, 'Explique o ajuste em um comentário.'],
  decisao_invalida: [400, 'Decisão inválida.'],
  sem_rascunho: [409, 'Salve um rascunho antes de publicar.'],
  status_invalido: [400, 'Status inválido.'],
  comentario_alvo_invalido: [403, 'Você não tem acesso a este item.'],
  limite_invalido: [400, 'Requisição inválida.'],
  apenas_cliente: [403, 'Só o cliente pode aprovar ou pedir ajustes.'],
  comentario_longo: [400, 'Comentário longo demais (máx. 5.000 caracteres).'],
  cliente_imutavel: [400, 'Não é possível mover o item para outro cliente.'],
};

export function respostaDeErro(falha) {
  if (falha instanceof ErroValidacao) return erro(400, 'validacao', falha.message, { campo: falha.campo });
  if (falha instanceof ErroSupabase) {
    const conhecido = MENSAGENS_BANCO[falha.message];
    if (conhecido) return erro(conhecido[0], falha.message, conhecido[1]);
    if (falha.codigo === '42501' || falha.status === 403) return erro(403, 'proibido', 'Você não tem permissão para isso.');
    if (falha.codigo === '23505') return erro(409, 'duplicado', 'Já existe um registro igual.');
    if (falha.codigo === '23503') return erro(409, 'vinculado', 'Há registros ligados a este item.');
    if (falha.codigo === 'PGRST116') return erro(404, 'nao_encontrado', 'Não encontrado.');
    // Tabela que ainda não existe no banco: falta rodar uma migração no SQL Editor do Supabase.
    if (falha.codigo === 'PGRST205' || falha.codigo === '42P01') {
      const tabela = /'public\.([a-z_]+)'/.exec(falha.message || '')?.[1] || '';
      const migracao = tabela.startsWith('crm_') ? ' (20261228000100_crm.sql)' : '';
      return erro(503, 'migracao_pendente', `O banco ainda não tem esta parte da plataforma. Rode a migração mais recente no SQL Editor do Supabase${migracao} e recarregue.`);
    }
    if (falha.codigo === '23514' || falha.codigo === '22P02' || falha.codigo === '22023' || falha.codigo === '22001') {
      return erro(400, 'validacao', 'Algum dado está fora do formato aceito.');
    }
    if (falha.status === 401) return erro(401, 'sessao', 'Sua sessão terminou. Entre de novo.');
  }
  throw falha; // o portão registra e responde 500
}

async function executar(context, autorizar, fn, opcoes) {
  try {
    const { resposta, situacao } = await autorizar(context);
    if (resposta) return resposta;
    let corpo = {};
    if (context.request.method === 'POST' && !opcoes.binario) {
      const { dados, erro: e } = await lerCorpoJson(context.request, opcoes.limite);
      if (e === 'corpo_grande') return erro(413, 'corpo_grande', 'Conteúdo grande demais.');
      if (e) return erro(400, e, 'Requisição inválida.');
      corpo = dados;
    }
    return await fn({ ...context, situacao, corpo, token: context.data.sessao.at });
  } catch (falha) {
    return respostaDeErro(falha);
  }
}

export const rotaAdmin = (fn, opcoes = {}) => (context) => executar(context, exigirAdmin, fn, opcoes);
// Dados de clientes: cliente (só os dele, pela RLS) ou admin com MFA confirmado nesta sessão.
export const rotaLogado = (fn, opcoes = {}) => (context) =>
  executar(
    context,
    async (c) => {
      const r = await exigirSessao(c);
      if (r.resposta || r.situacao.papel !== 'admin') return r;
      return exigirAdmin(c);
    },
    fn,
    opcoes
  );
// Dados da própria pessoa (notificações, privacidade): basta a sessão.
export const rotaPropria = (fn, opcoes = {}) => (context) => executar(context, exigirSessao, fn, opcoes);
export const rotaCliente = (fn, opcoes = {}) => (context) =>
  executar(
    context,
    async (c) => {
      const r = await exigirSessao(c);
      if (r.resposta) return r;
      if (r.situacao.papel !== 'cliente') return { resposta: erro(403, 'proibido', 'Área exclusiva do cliente.') };
      return r;
    },
    fn,
    opcoes
  );

// Monta filtros PostgREST com valores codificados (nunca concatena texto cru do usuário).
export const eq = (v) => `eq.${encodeURIComponent(v)}`;
