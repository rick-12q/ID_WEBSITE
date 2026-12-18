-- =====================================================================
-- Plataforma ID · Fase 3 · Cronograma e Estratégias
-- Migração ADITIVA. Nada é apagado; políticas anteriores continuam valendo.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Cronograma: índice para o quadro (colunas por status, ordem por data)
-- ---------------------------------------------------------------------
create index if not exists atividades_cliente_status on public.atividades (cliente_id, status, data);

-- ---------------------------------------------------------------------
-- Estratégias: rascunho separado do que o cliente vê.
-- public.estrategias (Fase 1) guarda só a versão PUBLICADA, que o cliente lê.
-- O rascunho fica numa tabela que só a equipe lê.
-- ---------------------------------------------------------------------
create table public.estrategia_rascunhos (
  cliente_id     uuid not null references public.clientes (id) on delete cascade,
  tipo           public.tipo_estrategia not null,
  html           text not null check (octet_length(html) between 1 and 1048576),
  atualizado_por uuid references auth.users (id) on delete set null default auth.uid(),
  atualizado_em  timestamptz not null default now(),
  primary key (cliente_id, tipo)
);
create trigger estrategia_rascunhos_atualizado before update on public.estrategia_rascunhos
  for each row execute function public.tocar_atualizado_em();

-- Cada publicação vira uma versão (para consultar e restaurar).
create table public.estrategia_versoes (
  id            uuid primary key default gen_random_uuid(),
  cliente_id    uuid not null references public.clientes (id) on delete cascade,
  tipo          public.tipo_estrategia not null,
  html          text not null check (octet_length(html) <= 1048576),
  publicado_por uuid references auth.users (id) on delete set null default auth.uid(),
  publicado_em  timestamptz not null default now()
);
create index estrategia_versoes_cliente on public.estrategia_versoes (cliente_id, tipo, publicado_em desc);

alter table public.estrategia_rascunhos enable row level security;
alter table public.estrategia_versoes enable row level security;
revoke all on public.estrategia_rascunhos, public.estrategia_versoes from anon, authenticated;
grant select, insert, update, delete on public.estrategia_rascunhos to authenticated;
grant select on public.estrategia_versoes to authenticated;

create policy estrategia_rascunhos_admin on public.estrategia_rascunhos for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy estrategia_versoes_admin_ler on public.estrategia_versoes for select to authenticated
  using (public.is_admin());

-- Publica o rascunho: copia para estrategias (visível ao cliente) e grava a versão.
create function public.publicar_estrategia(p_cliente_id uuid, p_tipo public.tipo_estrategia)
returns timestamptz
language plpgsql security definer set search_path = '' as $$
declare
  conteudo text;
  quando timestamptz := now();
begin
  if not public.is_admin() then
    raise exception 'apenas_admin' using errcode = '42501';
  end if;
  select html into conteudo from public.estrategia_rascunhos where cliente_id = p_cliente_id and tipo = p_tipo;
  if conteudo is null then
    raise exception 'sem_rascunho' using errcode = 'P0001';
  end if;
  insert into public.estrategias (cliente_id, tipo, html, publicado, publicado_em, criado_por)
  values (p_cliente_id, p_tipo, conteudo, true, quando, auth.uid())
  on conflict (cliente_id, tipo) do update
    set html = excluded.html, publicado = true, publicado_em = quando;
  insert into public.estrategia_versoes (cliente_id, tipo, html, publicado_por, publicado_em)
  values (p_cliente_id, p_tipo, conteudo, auth.uid(), quando);
  return quando;
end $$;
revoke all on function public.publicar_estrategia(uuid, public.tipo_estrategia) from public, anon;
grant execute on function public.publicar_estrategia(uuid, public.tipo_estrategia) to authenticated;

-- Tira do ar sem apagar (o cliente deixa de ver; a versão continua guardada).
create function public.despublicar_estrategia(p_cliente_id uuid, p_tipo public.tipo_estrategia)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then
    raise exception 'apenas_admin' using errcode = '42501';
  end if;
  update public.estrategias set publicado = false where cliente_id = p_cliente_id and tipo = p_tipo;
end $$;
revoke all on function public.despublicar_estrategia(uuid, public.tipo_estrategia) from public, anon;
grant execute on function public.despublicar_estrategia(uuid, public.tipo_estrategia) to authenticated;
