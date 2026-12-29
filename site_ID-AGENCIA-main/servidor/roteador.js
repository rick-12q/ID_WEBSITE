// Tabela de rotas da /api para tudo que não tem arquivo próprio em functions/api.
// Cada rota: método, padrão (com :parametros) e função. Parâmetros chegam em context.params.
import * as rotas from './rotas.js';
import * as clientes from './rotas/clientes.js';
import * as operacao from './rotas/operacao.js';
import * as conteudo from './rotas/conteudo.js';
import * as crm from './rotas/crm.js';
import { aprovacoesEquipe, rotasDe } from './rotas/conteudo.js';
import * as painel from './rotas/painel.js';

const TABELA = [];

export function registrar(metodo, padrao, funcao) {
  const nomes = [];
  const regex = new RegExp(
    '^' +
      padrao.replace(/\/:([a-z_]+)/g, (_, n) => {
        nomes.push(n);
        return '/([0-9a-fA-F-]{36}|[A-Za-z0-9_.-]{1,80})';
      }) +
      '/?$'
  );
  TABELA.push({ metodo, regex, nomes, funcao });
}

// As rotas da Fase 1 também têm arquivo próprio em functions/api (que tem prioridade no Pages);
// registrá-las aqui permite testar tudo pelo mesmo despachante.
registrar('POST', '/api/login', rotas.login);
registrar('GET', '/api/sessao', rotas.sessaoAtual);
registrar('POST', '/api/logout', rotas.logout);
registrar('POST', '/api/senha', rotas.senha);
registrar('GET', '/api/uso', rotas.uso);
registrar('POST', '/api/mfa/cadastrar', rotas.mfaCadastrar);
registrar('POST', '/api/mfa/verificar', rotas.mfaVerificar);
registrar('GET', '/api/mfa/estado', rotas.mfaEstado);
registrar('GET', '/api/eu', rotas.eu);

// Fase 2 · clientes, acessos, logos, dashboards
registrar('GET', '/api/admin/resumo', clientes.resumoAdmin);
registrar('GET', '/api/cliente/resumo', clientes.resumoCliente);
registrar('GET', '/api/cliente/empresa', clientes.minhaEmpresa);
registrar('GET', '/api/clientes', clientes.listarClientes);
registrar('POST', '/api/clientes', clientes.criarCliente);
registrar('GET', '/api/clientes/:id', clientes.obterCliente);
registrar('POST', '/api/clientes/:id', clientes.editarCliente);
registrar('POST', '/api/clientes/:id/status', clientes.alterarStatus);
registrar('POST', '/api/clientes/:id/excluir', clientes.excluirCliente);
registrar('GET', '/api/clientes/:id/historico', clientes.historicoCliente);
registrar('POST', '/api/clientes/:id/acesso', clientes.criarAcesso);
registrar('POST', '/api/clientes/:id/acesso/nova-senha', clientes.novaSenhaTemporaria);
registrar('GET', '/api/clientes/:id/logo', clientes.verLogo);
registrar('POST', '/api/clientes/:id/logo', clientes.enviarLogo);
registrar('POST', '/api/clientes/:id/logo/remover', clientes.removerLogo);

// Fase 3 · cronograma e estratégias
registrar('GET', '/api/atividades', operacao.listarAtividades);
registrar('POST', '/api/atividades', operacao.criarAtividade);
registrar('POST', '/api/atividades/:id', operacao.editarAtividade);
registrar('POST', '/api/atividades/:id/excluir', operacao.excluirAtividade);
registrar('GET', '/api/estrategias', operacao.listarEstrategias);
registrar('POST', '/api/estrategias/versoes/:id/restaurar', operacao.restaurarVersao);
registrar('GET', '/api/estrategias/:tipo/html', operacao.htmlEstrategia);
registrar('GET', '/api/estrategias/:tipo/versoes', operacao.versoesEstrategia);
registrar('POST', '/api/estrategias/:tipo/rascunho', operacao.salvarRascunho);
registrar('POST', '/api/estrategias/:tipo/publicar', operacao.publicarEstrategia);
registrar('POST', '/api/estrategias/:tipo/despublicar', operacao.despublicarEstrategia);

// Fase 4 · conteúdo mensal, roteiros e aprovações
for (const [tipo, base] of [['conteudo', '/api/conteudos'], ['roteiro', '/api/roteiros']]) {
  const r = rotasDe(tipo);
  registrar('GET', base, r.listar);
  registrar('POST', base, r.criar);
  registrar('GET', `${base}/:id`, r.obter);
  registrar('POST', `${base}/:id`, r.editar);
  registrar('POST', `${base}/:id/excluir`, r.excluir);
  registrar('POST', `${base}/:id/avaliar`, r.avaliar);
  registrar('POST', `${base}/:id/comentarios`, r.comentar);
  registrar('POST', `${base}/:id/notas`, r.anotar);
}
registrar('GET', '/api/aprovacoes', aprovacoesEquipe);
registrar('GET', '/api/conteudos/:id/capa', conteudo.verCapa);
registrar('GET', '/api/crm', crm.listar);
registrar('POST', '/api/crm/leads', crm.criar);
registrar('POST', '/api/crm/leads/:id', crm.editar);
registrar('POST', '/api/crm/leads/:id/excluir', crm.excluir);
registrar('POST', '/api/crm/leads/:id/contatos', crm.registrar);
registrar('POST', '/api/crm/contatos/:id', crm.editarContato);
registrar('POST', '/api/crm/contatos/:id/excluir', crm.excluirContato);
registrar('GET', '/api/crm/contatos/:id/print', crm.verPrint);
registrar('POST', '/api/crm/contatos/:id/print', crm.enviarPrint);
registrar('POST', '/api/conteudos/:id/capa', conteudo.enviarCapa);
registrar('POST', '/api/conteudos/:id/capa/remover', conteudo.removerCapa);
registrar('GET', '/api/roteiros/:id/arquivo', conteudo.baixarArquivoRoteiro);
registrar('POST', '/api/roteiros/:id/arquivo', conteudo.enviarArquivoRoteiro);
registrar('POST', '/api/roteiros/:id/arquivo/remover', conteudo.removerArquivoRoteiro);

// Fase 5 · métricas e notificações
registrar('GET', '/api/metricas', painel.listarMetricas);
registrar('POST', '/api/metricas', painel.salvarMetricas);
registrar('POST', '/api/metricas/:id/excluir', painel.excluirMetricas);
registrar('GET', '/api/notificacoes', painel.listarNotificacoes);
registrar('GET', '/api/notificacoes/contagem', painel.contarNotificacoes);
registrar('POST', '/api/notificacoes/lidas', painel.marcarLidas);

// Fase 6 · privacidade (LGPD) e exportação
registrar('GET', '/api/privacidade', painel.minhaPrivacidade);
registrar('POST', '/api/privacidade/consentimento', painel.registrarConsentimento);
registrar('POST', '/api/privacidade/solicitacoes', painel.criarSolicitacao);
registrar('GET', '/api/admin/solicitacoes', painel.solicitacoesEquipe);
registrar('POST', '/api/admin/solicitacoes/:id', painel.responderSolicitacao);
registrar('GET', '/api/exportar', painel.exportarDados);

export async function despachar(context) {
  const url = new URL(context.request.url);
  let metodoErrado = false;
  for (const r of TABELA) {
    const m = r.regex.exec(url.pathname);
    if (!m) continue;
    if (r.metodo !== context.request.method) {
      metodoErrado = true;
      continue;
    }
    const params = {};
    r.nomes.forEach((n, i) => (params[n] = decodeURIComponent(m[i + 1])));
    return r.funcao({ ...context, params, url });
  }
  if (metodoErrado) return rotas.metodoNaoPermitido();
  return rotas.naoEncontrado();
}
