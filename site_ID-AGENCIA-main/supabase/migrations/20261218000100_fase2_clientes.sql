-- =====================================================================
-- Plataforma ID · Fase 2 · Clientes, acessos, logos, dashboards
--
-- Migração ADITIVA: não apaga tabelas, colunas, dados nem políticas.
-- Toda função nova: search_path vazio; as SECURITY DEFINER conferem is_admin().
-- No Supabase, tabelas e funções novas ganham privilégios padrão para anon e
-- authenticated: por isso cada objeto novo tem revoke explícito logo abaixo.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Clientes: campo opcional de Instagram (só o @, sem URL)
-- ---------------------------------------------------------------------
alter table public.clientes
  add column if not exists instagram text check (instagram ~ '^[A-Za-z0-9._]{1,30}$');

-- ---------------------------------------------------------------------
-- Exclusão de cliente só sem dados. O caminho normal é arquivar.
-- (A política de DELETE da Fase 1 continua; este gatilho impede o cascade
--  acidental. Exclusão definitiva com dados só pelo SQL Editor, com
--  set local app.exclusao_definitiva = 'sim'.)
-- ---------------------------------------------------------------------
create function public.cliente_tem_dados(p_cliente_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.perfis where cliente_id = p_cliente_id)
      or exists (select 1 from public.atividades where cliente_id = p_cliente_id)
      or exists (select 1 from public.estrategias where cliente_id = p_cliente_id)
      or exists (select 1 from public.metricas where cliente_id = p_cliente_id)
      or exists (select 1 from public.conteudos where cliente_id = p_cliente_id)
      or exists (select 1 from public.roteiros where cliente_id = p_cliente_id)
$$;
revoke all on function public.cliente_tem_dados(uuid) from public, anon, authenticated;

create function public.impedir_exclusao_com_dados() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(current_setting('app.exclusao_definitiva', true), '') <> 'sim'
     and public.cliente_tem_dados(old.id) then
    raise exception 'cliente_com_dados' using errcode = 'P0001',
      hint = 'Arquive o cliente. Exclusão definitiva só pelo SQL Editor.';
  end if;
  return old;
end $$;
revoke all on function public.impedir_exclusao_com_dados() from public, anon, authenticated;
create trigger clientes_impedir_exclusao before delete on public.clientes
  for each row execute function public.impedir_exclusao_com_dados();

-- ---------------------------------------------------------------------
-- Limite de ações sensíveis por pessoa (criar acesso, gerar senha…)
-- ---------------------------------------------------------------------
create table public.limites_acao (
  user_id  uuid not null references auth.users (id) on delete cascade,
  acao     text not null check (char_length(acao) <= 60),
  janela   timestamptz not null,
  contagem integer not null default 0,
  primary key (user_id, acao, janela)
);
alter table public.limites_acao enable row level security;
revoke all on public.limites_acao from anon, authenticated;
-- sem políticas: só a função abaixo grava

-- Devolve true e conta a ação se ainda estiver dentro do limite da janela.
create function public.registrar_acao(p_acao text, p_limite integer, p_janela_segundos integer)
returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  inicio timestamptz;
  n integer;
begin
  if auth.uid() is null then return false; end if;
  if p_limite < 1 or p_limite > 1000 or p_janela_segundos < 1 or p_janela_segundos > 86400 then
    raise exception 'limite_invalido' using errcode = '22023';
  end if;
  inicio := to_timestamp(floor(extract(epoch from now()) / p_janela_segundos) * p_janela_segundos);
  insert into public.limites_acao (user_id, acao, janela, contagem)
  values (auth.uid(), p_acao, inicio, 1)
  on conflict (user_id, acao, janela) do update set contagem = public.limites_acao.contagem + 1
  returning contagem into n;
  delete from public.limites_acao where user_id = auth.uid() and janela < now() - interval '2 days';
  return n <= p_limite;
end $$;
revoke all on function public.registrar_acao(text, integer, integer) from public, anon;
grant execute on function public.registrar_acao(text, integer, integer) to authenticated;

-- ---------------------------------------------------------------------
-- Acesso do cliente (um por cliente)
-- ---------------------------------------------------------------------
-- Dados do acesso de um cliente, só para admin. O e-mail vem de auth.users.
create function public.acesso_do_cliente(p_cliente_id uuid)
returns table (user_id uuid, email text, nome text, precisa_trocar_senha boolean,
               bloqueado boolean, ultimo_acesso timestamptz, criado_em timestamptz)
language sql stable security definer set search_path = '' as $$
  select p.user_id, u.email::text, p.nome, p.precisa_trocar_senha,
         coalesce(u.banned_until > now(), false), u.last_sign_in_at, p.criado_em
    from public.perfis p
    join auth.users u on u.id = p.user_id
   where public.is_admin() and p.cliente_id = p_cliente_id and p.papel = 'cliente'
$$;
revoke all on function public.acesso_do_cliente(uuid) from public, anon;
grant execute on function public.acesso_do_cliente(uuid) to authenticated;

-- Liga um usuário recém-criado no Auth ao cliente. Confere tudo no banco:
-- quem chama é admin (aal2), o cliente existe e está ativo, ainda não tem acesso,
-- e o usuário não tem perfil (não dá para "rebaixar" ou mover alguém).
create function public.vincular_acesso_cliente(p_user_id uuid, p_cliente_id uuid, p_nome text)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then
    raise exception 'apenas_admin' using errcode = '42501';
  end if;
  if not exists (select 1 from public.clientes where id = p_cliente_id and status = 'ativo') then
    raise exception 'cliente_indisponivel' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.perfis where cliente_id = p_cliente_id) then
    raise exception 'cliente_ja_tem_acesso' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.perfis where user_id = p_user_id) then
    raise exception 'usuario_ja_vinculado' using errcode = 'P0001';
  end if;
  if not exists (select 1 from auth.users where id = p_user_id) then
    raise exception 'usuario_inexistente' using errcode = 'P0001';
  end if;
  insert into public.perfis (user_id, papel, cliente_id, nome, precisa_trocar_senha)
  values (p_user_id, 'cliente', p_cliente_id, nullif(left(trim(p_nome), 120), ''), true);
end $$;
revoke all on function public.vincular_acesso_cliente(uuid, uuid, text) from public, anon;
grant execute on function public.vincular_acesso_cliente(uuid, uuid, text) to authenticated;

-- Depois de uma nova senha temporária, o cliente precisa trocá-la no próximo acesso.
create function public.exigir_troca_de_senha(p_cliente_id uuid)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  alvo uuid;
begin
  if not public.is_admin() then
    raise exception 'apenas_admin' using errcode = '42501';
  end if;
  update public.perfis set precisa_trocar_senha = true
   where cliente_id = p_cliente_id and papel = 'cliente'
  returning user_id into alvo;
  return alvo;
end $$;
revoke all on function public.exigir_troca_de_senha(uuid) from public, anon;
grant execute on function public.exigir_troca_de_senha(uuid) to authenticated;

-- Exclui um cliente só se ele não tiver nenhum dado nem acesso.
create function public.excluir_cliente_sem_dados(p_cliente_id uuid)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then
    raise exception 'apenas_admin' using errcode = '42501';
  end if;
  if public.cliente_tem_dados(p_cliente_id) then
    raise exception 'cliente_com_dados' using errcode = 'P0001';
  end if;
  delete from public.clientes where id = p_cliente_id;
  if not found then
    raise exception 'cliente_inexistente' using errcode = 'P0002';
  end if;
end $$;
revoke all on function public.excluir_cliente_sem_dados(uuid) from public, anon;
grant execute on function public.excluir_cliente_sem_dados(uuid) to authenticated;

-- ---------------------------------------------------------------------
-- Histórico legível (com o nome de quem fez). Roda com a RLS de quem chama.
-- ---------------------------------------------------------------------
create function public.historico_do_cliente(p_cliente_id uuid, p_limite integer default 50)
returns table (id bigint, tabela text, registro_id uuid, acao text, autor text,
               status_anterior text, status_atual text, criado_em timestamptz)
language sql stable security invoker set search_path = '' as $$
  select h.id, h.tabela, h.registro_id, h.acao,
         coalesce(p.nome, case when p.papel = 'admin' then 'Equipe ID' else null end),
         h.status_anterior, h.status_atual, h.criado_em
    from public.historico h
    left join public.perfis p on p.user_id = h.autor_id
   where h.cliente_id = p_cliente_id
   order by h.criado_em desc, h.id desc
   limit least(greatest(coalesce(p_limite, 50), 1), 200)
$$;
revoke all on function public.historico_do_cliente(uuid, integer) from public, anon;
grant execute on function public.historico_do_cliente(uuid, integer) to authenticated;

-- ---------------------------------------------------------------------
-- Dashboards (SECURITY INVOKER: os números respeitam a RLS de quem pede)
-- ---------------------------------------------------------------------
create function public.resumo_admin()
returns jsonb
language sql stable security invoker set search_path = '' as $$
  select case when not public.is_admin() then null else jsonb_build_object(
    'clientes_ativos',     (select count(*) from public.clientes where status = 'ativo'),
    'clientes_suspensos',  (select count(*) from public.clientes where status = 'suspenso'),
    'clientes_sem_acesso', (select count(*) from public.clientes c where c.status = 'ativo'
                              and not exists (select 1 from public.perfis p where p.cliente_id = c.id)),
    'conteudos_pendentes', (select count(*) from public.conteudos where status = 'pendente'),
    'conteudos_ajustes',   (select count(*) from public.conteudos where status = 'ajustes'),
    'roteiros_pendentes',  (select count(*) from public.roteiros where status = 'pendente'),
    'roteiros_ajustes',    (select count(*) from public.roteiros where status = 'ajustes'),
    'atividades_semana',   (select count(*) from public.atividades
                              where data between current_date and current_date + 7
                                and status not in ('concluida', 'cancelada'))
  ) end
$$;
revoke all on function public.resumo_admin() from public, anon;
grant execute on function public.resumo_admin() to authenticated;

create function public.resumo_cliente()
returns jsonb
language sql stable security invoker set search_path = '' as $$
  select case when public.meu_cliente_id() is null then null else jsonb_build_object(
    'conteudos_pendentes', (select count(*) from public.conteudos where cliente_id = public.meu_cliente_id() and status = 'pendente'),
    'roteiros_pendentes',  (select count(*) from public.roteiros where cliente_id = public.meu_cliente_id() and status = 'pendente'),
    'atividades_semana',   (select count(*) from public.atividades where cliente_id = public.meu_cliente_id()
                              and data between current_date and current_date + 7
                              and status not in ('concluida', 'cancelada')),
    'proximas_atividades', coalesce((select jsonb_agg(a order by a.data, a.horario nulls last) from (
                              select id, titulo, data, horario, categoria, status from public.atividades
                               where cliente_id = public.meu_cliente_id() and data >= current_date
                                 and status not in ('concluida', 'cancelada')
                               order by data, horario nulls last limit 5) a), '[]'::jsonb)
  ) end
$$;
revoke all on function public.resumo_cliente() from public, anon;
grant execute on function public.resumo_cliente() to authenticated;

-- ---------------------------------------------------------------------
-- Logos: bucket privado no Supabase Storage (gratuito: 1 GB no plano Free)
-- Caminho: <cliente_id>/<arquivo>. Admin envia; o próprio cliente só lê o seu.
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('logos', 'logos', false, 2097152, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do nothing;

create policy logos_ler on storage.objects for select to authenticated
  using (bucket_id = 'logos' and (
    public.is_admin() or (storage.foldername(name))[1] = public.meu_cliente_id()::text));
create policy logos_admin_inserir on storage.objects for insert to authenticated
  with check (bucket_id = 'logos' and public.is_admin());
create policy logos_admin_alterar on storage.objects for update to authenticated
  using (bucket_id = 'logos' and public.is_admin()) with check (bucket_id = 'logos' and public.is_admin());
create policy logos_admin_excluir on storage.objects for delete to authenticated
  using (bucket_id = 'logos' and public.is_admin());
