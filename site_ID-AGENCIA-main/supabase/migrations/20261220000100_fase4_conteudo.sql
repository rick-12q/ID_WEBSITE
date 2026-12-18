-- =====================================================================
-- Plataforma ID · Fase 4 · Conteúdo mensal, vídeos, roteiros e aprovações
-- Migração ADITIVA. Nada é apagado; políticas anteriores continuam valendo.
-- =====================================================================

alter table public.conteudos
  add column if not exists formato text not null default 'reels'
    check (formato in ('reels', 'carrossel', 'estatico', 'stories', 'outro'));

-- ---------------------------------------------------------------------
-- Versões: editar título/legenda/vídeo (ou o texto do roteiro) cria nova versão
-- e volta o status para "pendente" (a versão nova precisa de nova aprovação).
-- ---------------------------------------------------------------------
create table public.conteudo_versoes (
  id            uuid primary key default gen_random_uuid(),
  conteudo_id   uuid not null references public.conteudos (id) on delete cascade,
  cliente_id    uuid not null references public.clientes (id) on delete cascade,
  versao        integer not null,
  titulo        text not null,
  legenda       text,
  drive_file_id text,
  status_final  public.status_aprovacao not null,
  criado_em     timestamptz not null default now()
);
create index conteudo_versoes_item on public.conteudo_versoes (conteudo_id, versao desc);

create table public.roteiro_versoes (
  id           uuid primary key default gen_random_uuid(),
  roteiro_id   uuid not null references public.roteiros (id) on delete cascade,
  cliente_id   uuid not null references public.clientes (id) on delete cascade,
  versao       integer not null,
  titulo       text not null,
  objetivo     text,
  texto        text not null,
  status_final public.status_aprovacao not null,
  criado_em    timestamptz not null default now()
);
create index roteiro_versoes_item on public.roteiro_versoes (roteiro_id, versao desc);

create function public.versionar_conteudo() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.cliente_id <> old.cliente_id then
    raise exception 'cliente_imutavel' using errcode = 'P0001';
  end if;
  if (new.titulo, new.legenda, new.drive_file_id) is distinct from (old.titulo, old.legenda, old.drive_file_id) then
    insert into public.conteudo_versoes (conteudo_id, cliente_id, versao, titulo, legenda, drive_file_id, status_final)
    values (old.id, old.cliente_id, old.versao, old.titulo, old.legenda, old.drive_file_id, old.status);
    new.versao := old.versao + 1;
    new.status := 'pendente';
  end if;
  return new;
end $$;
revoke all on function public.versionar_conteudo() from public, anon, authenticated;
create trigger conteudos_versionar before update on public.conteudos
  for each row execute function public.versionar_conteudo();

create function public.versionar_roteiro() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.cliente_id <> old.cliente_id then
    raise exception 'cliente_imutavel' using errcode = 'P0001';
  end if;
  if (new.titulo, new.objetivo, new.texto) is distinct from (old.titulo, old.objetivo, old.texto) then
    insert into public.roteiro_versoes (roteiro_id, cliente_id, versao, titulo, objetivo, texto, status_final)
    values (old.id, old.cliente_id, old.versao, old.titulo, old.objetivo, old.texto, old.status);
    new.versao := old.versao + 1;
    new.status := 'pendente';
  end if;
  return new;
end $$;
revoke all on function public.versionar_roteiro() from public, anon, authenticated;
create trigger roteiros_versionar before update on public.roteiros
  for each row execute function public.versionar_roteiro();

-- ---------------------------------------------------------------------
-- Avaliações do cliente (registro permanente de cada decisão)
-- ---------------------------------------------------------------------
create table public.avaliacoes (
  id          uuid primary key default gen_random_uuid(),
  cliente_id  uuid not null references public.clientes (id) on delete cascade,
  conteudo_id uuid references public.conteudos (id) on delete cascade,
  roteiro_id  uuid references public.roteiros (id) on delete cascade,
  versao      integer not null,
  decisao     public.status_aprovacao not null check (decisao in ('aprovado', 'ajustes')),
  comentario  text check (char_length(comentario) <= 5000),
  autor_id    uuid references auth.users (id) on delete set null default auth.uid(),
  criado_em   timestamptz not null default now(),
  constraint avaliacao_um_alvo check ((conteudo_id is null) <> (roteiro_id is null))
);
create index avaliacoes_cliente on public.avaliacoes (cliente_id, criado_em desc);

-- Notas internas dos vídeos (o cliente nunca lê), como as dos roteiros.
create table public.conteudo_notas_internas (
  id          uuid primary key default gen_random_uuid(),
  conteudo_id uuid not null references public.conteudos (id) on delete cascade,
  texto       text not null check (char_length(texto) between 1 and 5000),
  autor_id    uuid references auth.users (id) on delete set null default auth.uid(),
  criado_em   timestamptz not null default now()
);

alter table public.conteudo_versoes enable row level security;
alter table public.roteiro_versoes enable row level security;
alter table public.avaliacoes enable row level security;
alter table public.conteudo_notas_internas enable row level security;
revoke all on public.conteudo_versoes, public.roteiro_versoes, public.avaliacoes, public.conteudo_notas_internas from anon, authenticated;
grant select on public.conteudo_versoes, public.roteiro_versoes, public.avaliacoes to authenticated;
grant select, insert, delete on public.conteudo_notas_internas to authenticated;

create policy conteudo_versoes_ler on public.conteudo_versoes for select to authenticated
  using (public.is_admin() or cliente_id = public.meu_cliente_id());
create policy roteiro_versoes_ler on public.roteiro_versoes for select to authenticated
  using (public.is_admin() or cliente_id = public.meu_cliente_id());
create policy avaliacoes_ler on public.avaliacoes for select to authenticated
  using (public.is_admin() or cliente_id = public.meu_cliente_id());
create policy conteudo_notas_admin on public.conteudo_notas_internas for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------
-- Aprovar / pedir ajustes. Só o cliente dono, só a versão pendente.
-- Pedido de ajuste exige comentário. Tudo numa transação.
-- ---------------------------------------------------------------------
create function public.avaliar_item(p_tipo text, p_id uuid, p_decisao public.status_aprovacao, p_comentario text)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  dono uuid := public.meu_cliente_id();
  atual public.status_aprovacao;
  v integer;
  comentario text := nullif(btrim(coalesce(p_comentario, '')), '');
begin
  if dono is null or auth.uid() is null then
    raise exception 'apenas_cliente' using errcode = '42501';
  end if;
  if p_decisao not in ('aprovado', 'ajustes') then
    raise exception 'decisao_invalida' using errcode = 'P0001';
  end if;
  if p_decisao = 'ajustes' and (comentario is null or char_length(comentario) < 3) then
    raise exception 'comentario_obrigatorio' using errcode = 'P0001';
  end if;
  if comentario is not null and char_length(comentario) > 5000 then
    raise exception 'comentario_longo' using errcode = '22001';
  end if;

  if p_tipo = 'conteudo' then
    select status, versao into atual, v from public.conteudos where id = p_id and cliente_id = dono for update;
  elsif p_tipo = 'roteiro' then
    select status, versao into atual, v from public.roteiros where id = p_id and cliente_id = dono for update;
  else
    raise exception 'decisao_invalida' using errcode = 'P0001';
  end if;
  if atual is null then
    raise exception 'item_inexistente' using errcode = 'P0002';
  end if;
  if atual <> 'pendente' then
    raise exception 'ja_avaliado' using errcode = 'P0001';
  end if;

  if p_tipo = 'conteudo' then
    update public.conteudos set status = p_decisao where id = p_id;
    insert into public.avaliacoes (cliente_id, conteudo_id, versao, decisao, comentario) values (dono, p_id, v, p_decisao, comentario);
    if comentario is not null then
      perform set_config('app.comentario_de_avaliacao', 'sim', true);
      insert into public.comentarios (cliente_id, conteudo_id, texto) values (dono, p_id, comentario);
      perform set_config('app.comentario_de_avaliacao', '', true);
    end if;
  else
    update public.roteiros set status = p_decisao where id = p_id;
    insert into public.avaliacoes (cliente_id, roteiro_id, versao, decisao, comentario) values (dono, p_id, v, p_decisao, comentario);
    if comentario is not null then
      perform set_config('app.comentario_de_avaliacao', 'sim', true);
      insert into public.comentarios (cliente_id, roteiro_id, texto) values (dono, p_id, comentario);
      perform set_config('app.comentario_de_avaliacao', '', true);
    end if;
  end if;
end $$;
revoke all on function public.avaliar_item(text, uuid, public.status_aprovacao, text) from public, anon;
grant execute on function public.avaliar_item(text, uuid, public.status_aprovacao, text) to authenticated;
