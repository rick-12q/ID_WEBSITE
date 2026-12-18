// Autorização das rotas de dados.
//
// A barreira real é o banco (RLS + is_admin() exigindo aal2). Estas funções só evitam
// chamadas inúteis e devolvem respostas claras para o painel:
//  * exigirSessao(): sessão válida e próximo passo "pronto" (senha já trocada, cliente ativo).
//  * exigirAdmin(): além disso, papel admin e MFA confirmado nesta sessão (aal2).
//    Sem aal2, responde 403 "mfa_necessario" para o painel pedir o código (MFA sob demanda).
//  * confirmarAdminNoBanco(): antes de QUALQUER operação com a chave secreta, o próprio banco
//    confirma is_admin() com o token da pessoa. Quem decide continua sendo o banco.
import { erro } from './http.js';
import { situacao } from './sessao.js';
import { consultar, listarFatores } from './supabase.js';

export async function exigirSessao(context) {
  const { env, data } = context;
  if (!data.sessao) return { resposta: erro(401, 'sessao', 'Sua sessão terminou. Entre de novo.') };
  if (!data.situacao) data.situacao = await situacao(env, data.sessao, data.ip);
  const s = data.situacao;
  if (s.proximo === 'sem_acesso') return { resposta: erro(403, 'sem_acesso', 'Acesso indisponível.') };
  if (s.proximo !== 'pronto') return { resposta: erro(403, 'etapa_pendente', 'Conclua o primeiro acesso antes de continuar.', { proximo: s.proximo }) };
  return { situacao: s };
}

export async function exigirAdmin(context) {
  const r = await exigirSessao(context);
  if (r.resposta) return r;
  const { env, data } = context;
  if (r.situacao.papel !== 'admin') return { resposta: erro(403, 'proibido', 'Área exclusiva da equipe ID.') };
  if (data.sessao.aal !== 'aal2') {
    const fatores = await listarFatores(env, { accessToken: data.sessao.at, ip: data.ip });
    const temFator = fatores.some((f) => f.status === 'verified');
    return {
      resposta: erro(403, 'mfa_necessario', 'Confirme com o autenticador para continuar.', {
        fator: temFator ? 'verificar' : 'cadastrar',
      }),
    };
  }
  return { situacao: r.situacao };
}

export async function confirmarAdminNoBanco(env, sessao) {
  const r = await consultar(env, sessao.at, 'rpc/is_admin', { metodo: 'POST', corpo: {} });
  return r === true;
}
