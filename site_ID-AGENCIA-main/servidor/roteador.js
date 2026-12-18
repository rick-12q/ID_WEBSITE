// Tabela de rotas da /api para tudo que não tem arquivo próprio em functions/api.
// Cada rota: método, padrão (com :parametros) e função. Parâmetros chegam em context.params.
import * as rotas from './rotas.js';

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

registrar('GET', '/api/mfa/estado', rotas.mfaEstado);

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
