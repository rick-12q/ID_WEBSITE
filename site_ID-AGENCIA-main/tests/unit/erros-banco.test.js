import { describe, expect, it } from 'vitest';
import { respostaDeErro } from '../../servidor/base.js';
import { ErroSupabase } from '../../servidor/supabase.js';

describe('respostaDeErro: tabela que falta no banco', () => {
  it('avisa qual migração rodar quando a tabela do CRM não existe', async () => {
    const falha = new ErroSupabase(404, 'PGRST205', "Could not find the table 'public.crm_leads' in the schema cache");
    const r = respostaDeErro(falha);
    expect(r.status).toBe(503);
    const corpo = await r.json();
    expect(JSON.stringify(corpo)).toContain('20261228000100_crm.sql');
  });
  it('mensagem genérica para outras tabelas', async () => {
    const r = respostaDeErro(new ErroSupabase(404, '42P01', 'relation "public.outra" does not exist'));
    expect(r.status).toBe(503);
    expect(JSON.stringify(await r.json())).toContain('SQL Editor');
  });
});
