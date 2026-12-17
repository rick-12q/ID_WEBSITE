// Qualquer rota /api desconhecida responde 404 em JSON (nunca cai no HTML do site).
import { naoEncontrado } from '../../servidor/rotas.js';
export const onRequest = naoEncontrado;
