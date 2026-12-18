// Demais rotas /api: despachadas pela tabela em servidor/roteador.js.
// Rota desconhecida responde 404 em JSON (nunca cai no HTML do site).
import { despachar } from '../../servidor/roteador.js';
export const onRequest = despachar;
