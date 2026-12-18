// Fluxos da Fase 1 contra o banco real (RLS das migrações).
import { describe, expect, it } from 'vitest';
import { usarAmbiente } from './ambiente.js';

const amb = usarAmbiente();

describe('login e MFA sob demanda (banco real)', () => {
  it('admin entra sem código e a sessão fica em aal1', async () => {
    const s = await amb.comoAdminSemMfa();
    const r = await amb.chamar('GET', '/api/sessao', { sessao: s });
    expect(r.dados).toMatchObject({ papel: 'admin', proximo: 'pronto', aal: 'aal1' });
  });
  it('mfa/estado distingue quem já tem autenticador', async () => {
    const duda = await amb.comoAdminSemMfa();
    expect((await amb.chamar('GET', '/api/mfa/estado', { sessao: duda })).dados.fator).toBe('verificar');
    const isa = await amb.entrar('isa@id.test', 'Senha-da-Isa-2026');
    expect((await amb.chamar('GET', '/api/mfa/estado', { sessao: isa })).dados.fator).toBe('cadastrar');
  });
  it('no banco, admin em aal1 não é admin; em aal2 é', async () => {
    const { sb, ids } = amb;
    const aal1 = await sb.comoPapel('authenticated', { sub: ids.admin, aal: 'aal1' }, async (c) => (await c.query('select public.is_admin() v')).rows[0].v);
    const aal2 = await sb.comoPapel('authenticated', { sub: ids.admin, aal: 'aal2' }, async (c) => (await c.query('select public.is_admin() v')).rows[0].v);
    expect(aal1).toBe(false);
    expect(aal2).toBe(true);
  });
});
