// Autorização das rotas de dados.
//
// A barreira real é o banco (RLS + is_admin() exigindo aal2). Estas funções só evitam
// chamadas inúteis e devolvem respostas claras para o painel:
//  * exigirSessao(): sessão válida e próximo passo "pronto" (senha já trocada, cliente ativo).
//  * exigirAdmin(): além disso, papel admin (o MFA foi retirado por decisão da equipe).
//  * confirmarAdminNoBanco(): antes de QUALQUER operação com a chave secreta, o próprio banco
//    confirma is_admin() com o token da pessoa. Quem decide continua sendo o banco.
import { erro } from './http.js';
import { situacao } from './sessao.js';
import { consultar } from './supabase.js';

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
  if (r.situacao.papel !== 'admin') return { resposta: erro(403, 'proibido', 'Área exclusiva da equipe ID.') };
  return { situacao: r.situacao };
}

export async function confirmarAdminNoBanco(env, sessao) {
  const r = await consultar(env, sessao.at, 'rpc/is_admin', { metodo: 'POST', corpo: {} });
  return r === true;
}
