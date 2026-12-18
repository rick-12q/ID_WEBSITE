-- =====================================================================
-- Plataforma ID · Remoção do MFA (decisão da equipe em 18/12/2026)
-- is_admin() deixa de exigir aal2: basta o perfil admin.
-- Nada é apagado: mfa_verificado() continua existindo, e reativar o MFA
-- é só recriar is_admin() com "and public.mfa_verificado()".
-- =====================================================================
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.perfis p
    where p.user_id = auth.uid() and p.papel = 'admin'
  )
$$;
