// Sobe o Supabase falso como servidor HTTP local (só para o teste de ponta a ponta).
import { createServer } from 'node:http';
import { criarSupabaseFalso } from '../unit/supabase-falso.js';

const { fetchFalso } = criarSupabaseFalso();
const porta = Number(process.env.PORTA || 54321);

createServer(async (req, res) => {
  const partes = [];
  for await (const p of req) partes.push(p);
  const corpo = Buffer.concat(partes).toString();
  const r = await fetchFalso(`http://127.0.0.1:${porta}${req.url}`, {
    method: req.method,
    headers: Object.fromEntries(Object.entries(req.headers).filter(([, v]) => typeof v === 'string')),
    body: corpo || undefined,
  });
  res.writeHead(r.status, Object.fromEntries(r.headers));
  res.end(await r.text());
}).listen(porta, '127.0.0.1', () => console.log(`supabase falso em ${porta}`));
