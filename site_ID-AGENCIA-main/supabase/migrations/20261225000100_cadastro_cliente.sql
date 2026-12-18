-- =====================================================================
-- Plataforma ID · Cadastro feito pelo próprio cliente + aprovação da equipe
-- O cliente cria a conta (sem confirmação de e-mail, decisão da equipe);
-- a conta não vê nada até uma admin aprovar e ligar a um cliente.
-- Migração ADITIVA.
-- =====================================================================
create table public.pedidos_acesso (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null unique references auth.users (id) on delete cascade,
  nome         text not null check (char_length(nome) between 1 and 120),
  empresa      text not null check (char_length(empresa) between 1 and 160),
  email        text not null check (char_length(email) <= 254),
  telefone     text check (char_length(telefone) <= 40),
  status       text not null default 'pendente' check (status in ('pendente', 'aprovado', 'recusado')),
  ip_hash      text check (char_length(ip_hash) <= 128),
  cliente_id   uuid references public.clientes (id) on delete set null,
  decidido_por uuid references auth.users (id) on delete set null,
  decidido_em  timestamptz,
  criado_em    timestamptz not null default now()
);
create index pedidos_acesso_status on public.pedidos_acesso (status, criado_em desc);
alter table public.pedidos_acesso enable row level security;
revoke all on public.pedidos_acesso from anon, authenticated;
grant select on public.pedidos_acesso to authenticated;
create policy pedidos_ler on public.pedidos_acesso for select to authenticated
  using (public.is_admin() or user_id = auth.uid());

-- Chamada só pela camada /api (chave secreta), logo depois de criar o usuário no Auth.
-- Limite: 5 pedidos por IP (hash) em 24 h.
create function public.criar_pedido_acesso(p_user_id uuid, p_nome text, p_empresa text, p_email text, p_telefone text, p_ip_hash text)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  novo uuid;
begin
  if p_ip_hash is not null and (select count(*) from public.pedidos_acesso
       where ip_hash = p_ip_hash and criado_em > now() - interval '24 hours') >= 5 then
    raise exception 'limite_cadastros' using errcode = 'P0001';
  end if;
  insert into public.pedidos_acesso (user_id, nome, empresa, email, telefone, ip_hash)
  values (p_user_id, left(btrim(p_nome), 120), left(btrim(p_empresa), 160), lower(btrim(p_email)), nullif(left(btrim(coalesce(p_telefone, '')), 40), ''), p_ip_hash)
  returning id into novo;
  insert into public.notificacoes (destinatario_id, tipo, titulo, link)
  select p.user_id, 'pedido_acesso', left('Novo pedido de acesso: ' || btrim(p_empresa), 200), '/painel/admin/clientes'
    from public.perfis p where p.papel = 'admin';
  return novo;
end $$;
revoke all on function public.criar_pedido_acesso(uuid, text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.criar_pedido_acesso(uuid, text, text, text, text, text) to service_role;

-- Aprovar: cria o cliente (ou usa um já cadastrado sem acesso) e libera a conta.
create function public.aprovar_pedido_acesso(p_id uuid, p_cliente_id uuid default null)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  p public.pedidos_acesso;
  cli uuid := p_cliente_id;
begin
  if not public.is_admin() then
    raise exception 'apenas_admin' using errcode = '42501';
  end if;
  select * into p from public.pedidos_acesso where id = p_id for update;
  if p.id is null then
    raise exception 'item_inexistente' using errcode = 'P0002';
  end if;
  if p.status <> 'pendente' then
    raise exception 'pedido_decidido' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.perfis where user_id = p.user_id) then
    raise exception 'usuario_ja_vinculado' using errcode = 'P0001';
  end if;
  if cli is null then
    insert into public.clientes (nome_empresa, contato_nome, contato_email, contato_telefone)
    values (p.empresa, p.nome, p.email, p.telefone)
    returning id into cli;
  else
    if not exists (select 1 from public.clientes where id = cli and status = 'ativo') then
      raise exception 'cliente_indisponivel' using errcode = 'P0001';
    end if;
    if exists (select 1 from public.perfis where cliente_id = cli) then
      raise exception 'cliente_ja_tem_acesso' using errcode = 'P0001';
    end if;
  end if;
  insert into public.perfis (user_id, papel, cliente_id, nome, precisa_trocar_senha)
  values (p.user_id, 'cliente', cli, p.nome, false);
  update public.pedidos_acesso
     set status = 'aprovado', cliente_id = cli, decidido_por = auth.uid(), decidido_em = now()
   where id = p_id;
  insert into public.notificacoes (destinatario_id, cliente_id, tipo, titulo, link)
  values (p.user_id, cli, 'acesso_aprovado', 'Seu acesso foi aprovado. Bem-vinda à ID!', '/painel/cliente');
  return cli;
end $$;
revoke all on function public.aprovar_pedido_acesso(uuid, uuid) from public, anon;
grant execute on function public.aprovar_pedido_acesso(uuid, uuid) to authenticated;

-- Recusar: marca o pedido e devolve o usuário para a /api excluir a conta no Auth.
create function public.recusar_pedido_acesso(p_id uuid)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  alvo uuid;
begin
  if not public.is_admin() then
    raise exception 'apenas_admin' using errcode = '42501';
  end if;
  update public.pedidos_acesso
     set status = 'recusado', decidido_por = auth.uid(), decidido_em = now()
   where id = p_id and status = 'pendente'
  returning user_id into alvo;
  if alvo is null then
    raise exception 'pedido_decidido' using errcode = 'P0001';
  end if;
  return alvo;
end $$;
revoke all on function public.recusar_pedido_acesso(uuid) from public, anon;
grant execute on function public.recusar_pedido_acesso(uuid) to authenticated;
