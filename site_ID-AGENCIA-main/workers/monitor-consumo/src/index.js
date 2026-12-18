// Monitor de consumo do Cloudflare (Worker separado, plano Free).
// De hora em hora: lê quantas requisições de Workers/Pages Functions a conta usou hoje (UTC)
// e grava no Supabase. O banco gera os alertas internos em 50%, 75% e 90%.
//
// Custos: ~24 requisições/dia deste próprio Worker. Usa 1 dos 5 Cron Triggers do plano Free.
// Segredos (wrangler secret put): CF_API_TOKEN (só "Account Analytics: Read"),
// SUPABASE_CHAVE_SECRETA. Variáveis: CF_ACCOUNT_ID, SUPABASE_URL, LIMITE_DIARIO.

const CONSULTA = `
query Consumo($conta: string!, $inicio: Time!, $fim: Time!) {
  viewer {
    accounts(filter: { accountTag: $conta }) {
      workers: workersInvocationsAdaptive(limit: 10000, filter: { datetime_geq: $inicio, datetime_leq: $fim }) {
        sum { requests }
      }
      pages: pagesFunctionsInvocationsAdaptiveGroups(limit: 10000, filter: { datetime_geq: $inicio, datetime_leq: $fim }) {
        sum { requests }
      }
    }
  }
}`;

// Soma as requisições do dia. Se o dataset de Pages não existir na conta, usa só o de Workers.
// Se Pages Functions aparecerem nos dois datasets, a soma superestima: os alertas chegam ANTES, nunca depois.
export function somarRequisicoes(resposta) {
  const conta = resposta?.data?.viewer?.accounts?.[0];
  if (!conta) throw new Error('resposta da API de métricas sem dados da conta');
  const soma = (linhas) => (Array.isArray(linhas) ? linhas.reduce((t, l) => t + Number(l?.sum?.requests || 0), 0) : 0);
  return soma(conta.workers) + soma(conta.pages);
}

export function inicioDoDiaUtc(agora = new Date()) {
  return new Date(Date.UTC(agora.getUTCFullYear(), agora.getUTCMonth(), agora.getUTCDate())).toISOString();
}

async function consultarCloudflare(env, agora) {
  const pedir = (query) =>
    fetch('https://api.cloudflare.com/client/v4/graphql', {
      method: 'POST',
      headers: { authorization: `Bearer ${env.CF_API_TOKEN}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        query,
        variables: { conta: env.CF_ACCOUNT_ID, inicio: inicioDoDiaUtc(agora), fim: agora.toISOString() },
      }),
    }).then((r) => r.json());

  let resposta = await pedir(CONSULTA);
  // Conta sem o dataset de Pages: refaz só com Workers.
  if (resposta?.errors?.length && !resposta?.data?.viewer) {
    resposta = await pedir(CONSULTA.replace(/pages:[\s\S]*?\}\s*\}\n/, ''));
  }
  if (resposta?.errors?.length && !resposta?.data?.viewer) {
    throw new Error(`API de métricas: ${resposta.errors.map((e) => e.message).join('; ')}`);
  }
  return somarRequisicoes(resposta);
}

export async function registrar(env, agora = new Date()) {
  const requisicoes = await consultarCloudflare(env, agora);
  const limite = Number(env.LIMITE_DIARIO || 100000);
  const r = await fetch(`${env.SUPABASE_URL.replace(/\/+$/, '')}/rest/v1/rpc/registrar_uso_cloudflare`, {
    method: 'POST',
    headers: { apikey: env.SUPABASE_CHAVE_SECRETA, 'content-type': 'application/json' },
    body: JSON.stringify({ p_dia: inicioDoDiaUtc(agora).slice(0, 10), p_requisicoes: requisicoes, p_limite: limite }),
  });
  if (!r.ok) throw new Error(`Supabase respondeu ${r.status}`);
  return { requisicoes, limite, ...(await r.json()) };
}

// Lembretes de compromissos (próximas 48 h). Idempotente; o painel também gera ao abrir as notificações.
export async function gerarLembretes(env) {
  const r = await fetch(`${env.SUPABASE_URL.replace(/\/+$/, '')}/rest/v1/rpc/gerar_lembretes`, {
    method: 'POST',
    headers: { apikey: env.SUPABASE_CHAVE_SECRETA, 'content-type': 'application/json' },
    body: '{}',
  });
  if (!r.ok) throw new Error(`Supabase respondeu ${r.status}`);
  return r.json();
}

export default {
  async scheduled(_evento, env, ctx) {
    ctx.waitUntil(
      Promise.allSettled([
        registrar(env).then((r) => console.log('consumo', JSON.stringify(r))),
        gerarLembretes(env).then((n) => console.log('lembretes', n)),
      ]).then((rs) => rs.filter((x) => x.status === 'rejected').forEach((x) => console.error('monitor-consumo', x.reason?.message)))
    );
  },
  // Sem rota HTTP: o Worker só roda pelo agendamento (não gasta cota com visitas).
  async fetch() {
    return new Response('Not found', { status: 404 });
  },
};
