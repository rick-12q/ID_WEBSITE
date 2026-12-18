-- Remove a exigência de MFA (aal2) para reconhecer administradores.
-- A autorização continua vinculada ao perfil admin autenticado e às políticas RLS.
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.perfis p
    where p.user_id = auth.uid() and p.papel = 'admin'
  )
$$;
