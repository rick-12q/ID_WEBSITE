-- =====================================================================
-- Plataforma ID · Fase 1 · Fundação do banco
--
-- Princípios:
--  * Toda tabela com dado de cliente tem cliente_id obrigatório e RLS ligada.
--  * Leitura: is_admin() OU cliente_id = meu_cliente_id().
--  * Escrita de cliente só por funções que conferem a posse do registro.
--  * Admin só tem poder com MFA verificado (aal2) — ver is_admin().
--  * Nenhum acesso anônimo a dados.
--  * Funções SECURITY DEFINER sempre com search_path vazio.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Tipos
-- ---------------------------------------------------------------------
create type public.papel_usuario as enum ('admin', 'cliente');
create type public.status_cliente as enum ('ativo', 'suspenso', 'arquivado');
create type public.status_atividade as enum ('a_fazer', 'em_andamento', 'concluida', 'cancelada');
create type public.categoria_atividade as enum ('gravacao', 'reuniao', 'entrega', 'publicacao', 'aprovacao', 'revisao', 'outro');
create type public.tipo_estrategia as enum ('brandbook', 'diagnostico');
create type public.status_aprovacao as enum ('pendente', 'ajustes', 'aprovado');
create type public.origem_metrica as enum ('manual', 'meta_api');

-- ---------------------------------------------------------------------
-- Utilitário: atualizado_em
-- ---------------------------------------------------------------------
create function public.tocar_atualizado_em() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.atualizado_em := now();
  return new;
end $$;

-- ---------------------------------------------------------------------
-- Clientes e perfis
-- ---------------------------------------------------------------------
create table public.clientes (
  id               uuid primary key default gen_random_uuid(),
  nome_empresa     text not null check (char_length(nome_empresa) between 1 and 160),
  contato_nome     text check (char_length(contato_nome) <= 160),
  contato_email    text check (char_length(contato_email) <= 254),
  contato_telefone text check (char_length(contato_telefone) <= 40),
  cor_primaria     text check (cor_primaria ~ '^#[0-9A-Fa-f]{6}$'),
  cor_secundaria   text check (cor_secundaria ~ '^#[0-9A-Fa-f]{6}$'),
  logo_path        text check (char_length(logo_path) <= 300),
  status           public.status_cliente not null default 'ativo',
  criado_em        timestamptz not null default now(),
  atualizado_em    timestamptz not null default now(),
  arquivado_em     timestamptz
);
create trigger clientes_atualizado before update on public.clientes
  for each row execute function public.tocar_atualizado_em();

create table public.perfis (
  user_id              uuid primary key references auth.users (id) on delete cascade,
  papel                public.papel_usuario not null,
  cliente_id           uuid references public.clientes (id) on delete restrict,
  nome                 text check (char_length(nome) <= 120),
  precisa_trocar_senha boolean not null default true,
  criado_em            timestamptz not null default now(),
  constraint perfil_coerente check (
    (papel = 'admin' and cliente_id is null) or
    (papel = 'cliente' and cliente_id is not null)
  )
);
-- Cada cliente tem exatamente um acesso.
create unique index perfis_um_acesso_por_cliente on public.perfis (cliente_id) where papel = 'cliente';

-- ---------------------------------------------------------------------
-- Funções de autorização (leem o servidor, nunca o que o navegador envia)
-- ---------------------------------------------------------------------
create function public.mfa_verificado() returns boolean
language sql stable set search_path = '' as $$
  select coalesce((auth.jwt() ->> 'aal') = 'aal2', false)
$$;

-- Admin só conta como admin com MFA verificado no token atual.
create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.perfis p
    where p.user_id = auth.uid() and p.papel = 'admin'
  ) and public.mfa_verificado()
$$;

-- Cliente suspenso ou arquivado não tem cliente_id: tudo passa a ser negado.
create function public.meu_cliente_id() returns uuid
language sql stable security definer set search_path = '' as $$
  select p.cliente_id
  from public.perfis p
  join public.clientes c on c.id = p.cliente_id
  where p.user_id = auth.uid() and p.papel = 'cliente' and c.status = 'ativo'
$$;

revoke all on function public.is_admin() from public, anon;
revoke all on function public.meu_cliente_id() from public, anon;
revoke all on function public.mfa_verificado() from public, anon;
grant execute on function public.is_admin(), public.meu_cliente_id(), public.mfa_verificado() to authenticated, service_role;

-- ---------------------------------------------------------------------
-- Conteúdo por cliente
-- ---------------------------------------------------------------------
create table public.atividades (
  id            uuid primary key default gen_random_uuid(),
  cliente_id    uuid not null references public.clientes (id) on delete cascade,
  titulo        text not null check (char_length(titulo) between 1 and 200),
  descricao     text check (char_length(descricao) <= 5000),
  data          date not null,
  horario       time,
  categoria     public.categoria_atividade not null default 'outro',
  status        public.status_atividade not null default 'a_fazer',
  observacoes   text check (char_length(observacoes) <= 5000),
  ordem         integer not null default 0,
  criado_por    uuid references auth.users (id) on delete set null default auth.uid(),
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index atividades_cliente_data on public.atividades (cliente_id, data);
create trigger atividades_atualizado before update on public.atividades
  for each row execute function public.tocar_atualizado_em();

create table public.estrategias (
  id            uuid primary key default gen_random_uuid(),
  cliente_id    uuid not null references public.clientes (id) on delete cascade,
  tipo          public.tipo_estrategia not null,
  html          text not null check (octet_length(html) <= 1048576), -- até 1 MB
  publicado     boolean not null default false,
  publicado_em  timestamptz,
  criado_por    uuid references auth.users (id) on delete set null default auth.uid(),
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (cliente_id, tipo)
);
create trigger estrategias_atualizado before update on public.estrategias
  for each row execute function public.tocar_atualizado_em();

create table public.metricas (
  id                 uuid primary key default gen_random_uuid(),
  cliente_id         uuid not null references public.clientes (id) on delete cascade,
  mes                date not null check (extract(day from mes) = 1),
  seguidores         integer check (seguidores >= 0),
  alcance            integer check (alcance >= 0),
  impressoes         integer check (impressoes >= 0),
  visualizacoes      integer check (visualizacoes >= 0),
  interacoes         integer check (interacoes >= 0),
  curtidas           integer check (curtidas >= 0),
  comentarios        integer check (comentarios >= 0),
  compartilhamentos  integer check (compartilhamentos >= 0),
  salvamentos        integer check (salvamentos >= 0),
  origem             public.origem_metrica not null default 'manual',
  criado_em          timestamptz not null default now(),
  atualizado_em      timestamptz not null default now(),
  unique (cliente_id, mes)
);
create trigger metricas_atualizado before update on public.metricas
  for each row execute function public.tocar_atualizado_em();

create table public.conteudos (
  id                  uuid primary key default gen_random_uuid(),
  cliente_id          uuid not null references public.clientes (id) on delete cascade,
  mes                 date not null check (extract(day from mes) = 1),
  data_prevista       date,
  titulo              text not null check (char_length(titulo) between 1 and 200),
  legenda             text check (char_length(legenda) <= 2200),
  drive_file_id       text check (drive_file_id ~ '^[A-Za-z0-9_-]{20,100}$'),
  status              public.status_aprovacao not null default 'pendente',
  versao              integer not null default 1,
  criado_por          uuid references auth.users (id) on delete set null default auth.uid(),
  criado_em           timestamptz not null default now(),
  atualizado_em       timestamptz not null default now()
);
create index conteudos_cliente_mes on public.conteudos (cliente_id, mes);
create trigger conteudos_atualizado before update on public.conteudos
  for each row execute function public.tocar_atualizado_em();

create table public.roteiros (
  id              uuid primary key default gen_random_uuid(),
  cliente_id      uuid not null references public.clientes (id) on delete cascade,
  titulo          text not null check (char_length(titulo) between 1 and 200),
  objetivo        text check (char_length(objetivo) <= 2000),
  texto           text not null check (char_length(texto) <= 50000),
  data_prevista   date,
  status          public.status_aprovacao not null default 'pendente',
  versao          integer not null default 1,
  criado_por      uuid references auth.users (id) on delete set null default auth.uid(),
  criado_em       timestamptz not null default now(),
  atualizado_em   timestamptz not null default now()
);
create index roteiros_cliente on public.roteiros (cliente_id);
create trigger roteiros_atualizado before update on public.roteiros
  for each row execute function public.tocar_atualizado_em();

-- Observações internas da equipe: o cliente nunca lê.
create table public.roteiro_notas_internas (
  id          uuid primary key default gen_random_uuid(),
  roteiro_id  uuid not null references public.roteiros (id) on delete cascade,
  texto       text not null check (char_length(texto) <= 5000),
  autor_id    uuid references auth.users (id) on delete set null default auth.uid(),
  criado_em   timestamptz not null default now()
);

create table public.comentarios (
  id          uuid primary key default gen_random_uuid(),
  cliente_id  uuid not null references public.clientes (id) on delete cascade,
  conteudo_id uuid references public.conteudos (id) on delete cascade,
  roteiro_id  uuid references public.roteiros (id) on delete cascade,
  autor_id    uuid not null references auth.users (id) on delete cascade default auth.uid(),
  texto       text not null check (char_length(texto) between 1 and 5000),
  criado_em   timestamptz not null default now(),
  constraint comentario_um_alvo check ((conteudo_id is null) <> (roteiro_id is null))
);
create index comentarios_conteudo on public.comentarios (conteudo_id);
create index comentarios_roteiro on public.comentarios (roteiro_id);

-- O cliente_id do comentário tem que ser o do item comentado.
-- Impede que o Cliente A comente num item do Cliente B informando o próprio cliente_id.
create function public.conferir_alvo_comentario() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  dono uuid;
begin
  if new.conteudo_id is not null then
    select cliente_id into dono from public.conteudos where id = new.conteudo_id;
  else
    select cliente_id into dono from public.roteiros where id = new.roteiro_id;
  end if;
  if dono is null or dono <> new.cliente_id then
    raise exception 'comentario_alvo_invalido' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger comentarios_alvo before insert or update on public.comentarios
  for each row execute function public.conferir_alvo_comentario();

-- ---------------------------------------------------------------------
-- Histórico (só gatilhos gravam; ninguém altera nem apaga)
-- ---------------------------------------------------------------------
create table public.historico (
  id              bigint generated always as identity primary key,
  -- Sem chave estrangeira de propósito: o histórico sobrevive à exclusão do cliente
  -- (o prazo de retenção é tratado pela política de dados, não pelo cascade).
  cliente_id      uuid,
  tabela          text not null,
  registro_id     uuid not null,
  acao            text not null check (acao in ('criado', 'alterado', 'excluido')),
  autor_id        uuid,
  status_anterior text,
  status_atual    text,
  criado_em       timestamptz not null default now()
);
create index historico_cliente on public.historico (cliente_id, criado_em desc);

create function public.registrar_historico() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  reg jsonb := to_jsonb(coalesce(new, old));
  ant jsonb := case when tg_op = 'INSERT' then null else to_jsonb(old) end;
  atu jsonb := case when tg_op = 'DELETE' then null else to_jsonb(new) end;
  cli uuid;
begin
  cli := case when tg_table_name = 'clientes' then (reg ->> 'id')::uuid
              else (reg ->> 'cliente_id')::uuid end;
  insert into public.historico (cliente_id, tabela, registro_id, acao, autor_id, status_anterior, status_atual)
  values (
    cli,
    tg_table_name,
    (reg ->> 'id')::uuid,
    case tg_op when 'INSERT' then 'criado' when 'UPDATE' then 'alterado' else 'excluido' end,
    auth.uid(),
    ant ->> 'status',
    atu ->> 'status'
  );
  return coalesce(new, old);
end $$;

create trigger clientes_historico after insert or update or delete on public.clientes
  for each row execute function public.registrar_historico();
create trigger atividades_historico after insert or update or delete on public.atividades
  for each row execute function public.registrar_historico();
create trigger estrategias_historico after insert or update or delete on public.estrategias
  for each row execute function public.registrar_historico();
create trigger conteudos_historico after insert or update or delete on public.conteudos
  for each row execute function public.registrar_historico();
create trigger roteiros_historico after insert or update or delete on public.roteiros
  for each row execute function public.registrar_historico();

-- ---------------------------------------------------------------------
-- Notificações internas
-- ---------------------------------------------------------------------
create table public.notificacoes (
  id              uuid primary key default gen_random_uuid(),
  destinatario_id uuid not null references auth.users (id) on delete cascade,
  cliente_id      uuid references public.clientes (id) on delete cascade,
  tipo            text not null check (char_length(tipo) <= 60),
  titulo          text not null check (char_length(titulo) <= 200),
  link            text check (link ~ '^/painel/[A-Za-z0-9/_?=&.-]*$'),
  criado_em       timestamptz not null default now(),
  lida_em         timestamptz
);
create index notificacoes_destinatario on public.notificacoes (destinatario_id, lida_em, criado_em desc);

-- ---------------------------------------------------------------------
-- LGPD
-- ---------------------------------------------------------------------
create table public.consentimentos (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade default auth.uid(),
  tipo       text not null check (tipo in ('politica_privacidade', 'cookies_essenciais', 'conteudo_terceiros')),
  aceito     boolean not null,
  versao     text not null check (char_length(versao) <= 20),
  criado_em  timestamptz not null default now()
);

create table public.solicitacoes_titular (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade default auth.uid(),
  tipo        text not null check (tipo in ('correcao', 'exclusao', 'acesso')),
  descricao   text not null check (char_length(descricao) between 1 and 2000),
  status      text not null default 'aberta' check (status in ('aberta', 'em_analise', 'concluida')),
  criado_em   timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Segurança operacional (sem acesso pelo navegador)
-- ---------------------------------------------------------------------
-- Tentativas de login. A conta é guardada como hash SHA-256 do e-mail, nunca o e-mail.
create table public.tentativas_login (
  chave          text primary key check (char_length(chave) <= 200),
  falhas         integer not null default 0,
  ultima_falha   timestamptz not null default now()
);

-- Consumo diário do Cloudflare (preenchido pelo Worker de monitoramento).
create table public.uso_cloudflare (
  dia            date primary key,
  requisicoes    integer not null check (requisicoes >= 0),
  limite         integer not null default 100000 check (limite > 0),
  alerta_50      boolean not null default false,
  alerta_75      boolean not null default false,
  alerta_90      boolean not null default false,
  atualizado_em  timestamptz not null default now()
);

-- =====================================================================
-- Privilégios: nada para anônimos; o mínimo para usuários logados.
-- =====================================================================
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;

grant select on public.clientes, public.perfis, public.atividades, public.estrategias,
  public.metricas, public.conteudos, public.roteiros, public.roteiro_notas_internas,
  public.comentarios, public.historico, public.notificacoes, public.consentimentos,
  public.solicitacoes_titular, public.uso_cloudflare to authenticated;

grant insert, update, delete on public.clientes, public.atividades, public.estrategias,
  public.metricas, public.conteudos, public.roteiros, public.roteiro_notas_internas to authenticated;

grant insert on public.comentarios, public.consentimentos, public.solicitacoes_titular to authenticated;
grant delete on public.comentarios to authenticated;
grant update (status) on public.solicitacoes_titular to authenticated;
-- Notificação: o usuário só pode marcar como lida.
grant update (lida_em) on public.notificacoes to authenticated;
-- perfis, historico, tentativas_login e uso_cloudflare: sem escrita pelo navegador.

-- =====================================================================
-- RLS
-- =====================================================================
alter table public.clientes               enable row level security;
alter table public.perfis                 enable row level security;
alter table public.atividades             enable row level security;
alter table public.estrategias            enable row level security;
alter table public.metricas               enable row level security;
alter table public.conteudos              enable row level security;
alter table public.roteiros               enable row level security;
alter table public.roteiro_notas_internas enable row level security;
alter table public.comentarios            enable row level security;
alter table public.historico              enable row level security;
alter table public.notificacoes           enable row level security;
alter table public.consentimentos         enable row level security;
alter table public.solicitacoes_titular   enable row level security;
alter table public.tentativas_login       enable row level security;
alter table public.uso_cloudflare         enable row level security;

-- clientes
create policy clientes_ler on public.clientes for select to authenticated
  using (public.is_admin() or id = public.meu_cliente_id());
create policy clientes_admin_inserir on public.clientes for insert to authenticated
  with check (public.is_admin());
create policy clientes_admin_alterar on public.clientes for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy clientes_admin_excluir on public.clientes for delete to authenticated
  using (public.is_admin());

-- perfis: cada um lê o próprio; admin lê todos. Ninguém escreve pelo navegador.
create policy perfis_ler on public.perfis for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

-- Tabelas de conteúdo do cliente: leitura do dono ou admin; escrita só admin.
create policy atividades_ler on public.atividades for select to authenticated
  using (public.is_admin() or cliente_id = public.meu_cliente_id());
create policy atividades_admin on public.atividades for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy estrategias_ler on public.estrategias for select to authenticated
  using (public.is_admin() or (cliente_id = public.meu_cliente_id() and publicado));
create policy estrategias_admin on public.estrategias for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy metricas_ler on public.metricas for select to authenticated
  using (public.is_admin() or cliente_id = public.meu_cliente_id());
create policy metricas_admin on public.metricas for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy conteudos_ler on public.conteudos for select to authenticated
  using (public.is_admin() or cliente_id = public.meu_cliente_id());
create policy conteudos_admin on public.conteudos for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy roteiros_ler on public.roteiros for select to authenticated
  using (public.is_admin() or cliente_id = public.meu_cliente_id());
create policy roteiros_admin on public.roteiros for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy notas_internas_admin on public.roteiro_notas_internas for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- comentarios: o dono do item (ou admin) lê; cada um comenta como si mesmo.
create policy comentarios_ler on public.comentarios for select to authenticated
  using (public.is_admin() or cliente_id = public.meu_cliente_id());
create policy comentarios_inserir on public.comentarios for insert to authenticated
  with check (
    autor_id = auth.uid()
    and (public.is_admin() or cliente_id = public.meu_cliente_id())
  );
create policy comentarios_admin_excluir on public.comentarios for delete to authenticated
  using (public.is_admin());

-- historico: leitura do dono ou admin. Sem políticas de escrita.
create policy historico_ler on public.historico for select to authenticated
  using (public.is_admin() or cliente_id = public.meu_cliente_id());

-- notificacoes: só as próprias.
create policy notificacoes_ler on public.notificacoes for select to authenticated
  using (destinatario_id = auth.uid());
create policy notificacoes_marcar_lida on public.notificacoes for update to authenticated
  using (destinatario_id = auth.uid()) with check (destinatario_id = auth.uid());

-- consentimentos e solicitações LGPD: os próprios; admin lê e trata as solicitações.
create policy consentimentos_proprios on public.consentimentos for select to authenticated
  using (user_id = auth.uid());
create policy consentimentos_inserir on public.consentimentos for insert to authenticated
  with check (user_id = auth.uid());
create policy solicitacoes_ler on public.solicitacoes_titular for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
create policy solicitacoes_inserir on public.solicitacoes_titular for insert to authenticated
  with check (user_id = auth.uid());
create policy solicitacoes_admin_status on public.solicitacoes_titular for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- uso_cloudflare: só admin lê.
create policy uso_admin_ler on public.uso_cloudflare for select to authenticated
  using (public.is_admin());

-- tentativas_login: RLS ligada e nenhuma política = ninguém pelo navegador.

-- =====================================================================
-- Login: espera progressiva, nunca bloqueio permanente
-- Chamadas só pela camada /api (service_role / chave secreta).
-- =====================================================================
create function public._espera_por_falhas(falhas integer) returns integer
language sql immutable set search_path = '' as $$
  select case
    when falhas >= 10 then 900
    when falhas >= 8  then 300
    when falhas >= 5  then 60
    else 0
  end
$$;

-- p_conta = sha256(email minúsculo) em hex; p_ip = IP do CF-Connecting-IP.
create function public.verificar_login(p_conta text, p_ip text)
returns table (espera_segundos integer, exige_turnstile boolean)
language plpgsql security definer set search_path = '' as $$
declare
  janela constant interval := interval '24 hours';
  f_ci integer := 0; u_ci timestamptz;
  f_c  integer := 0;
  f_i  integer := 0; u_i timestamptz;
  espera integer := 0;
begin
  select t.falhas, t.ultima_falha into f_ci, u_ci from public.tentativas_login t
   where t.chave = 'ci:' || p_conta || '|' || p_ip and t.ultima_falha > now() - janela;
  select t.falhas into f_c from public.tentativas_login t
   where t.chave = 'c:' || p_conta and t.ultima_falha > now() - janela;
  select t.falhas, t.ultima_falha into f_i, u_i from public.tentativas_login t
   where t.chave = 'i:' || p_ip and t.ultima_falha > now() - janela;
  f_ci := coalesce(f_ci, 0); f_c := coalesce(f_c, 0); f_i := coalesce(f_i, 0);

  -- Espera só pela combinação conta + IP: um atacante em outro lugar não tranca a cliente.
  if f_ci > 0 then
    espera := greatest(0, public._espera_por_falhas(f_ci) - extract(epoch from now() - u_ci)::integer);
  end if;
  -- Teto por IP, para qualquer conta (o IP abusivo só prejudica a si mesmo).
  if f_i >= 30 then
    espera := greatest(espera, 900 - extract(epoch from now() - u_i)::integer);
  end if;

  espera_segundos := greatest(espera, 0);
  -- Turnstile: por combinação, por conta (global) ou por IP. Nunca bloqueia, só desafia.
  exige_turnstile := f_ci >= 3 or f_c >= 3 or f_i >= 10;
  return next;
end $$;

create function public.registrar_login(p_conta text, p_ip text, p_sucesso boolean)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  janela constant interval := interval '24 hours';
  k text;
begin
  if p_sucesso then
    delete from public.tentativas_login
     where chave in ('ci:' || p_conta || '|' || p_ip, 'c:' || p_conta);
    return;
  end if;
  foreach k in array array['ci:' || p_conta || '|' || p_ip, 'c:' || p_conta, 'i:' || p_ip] loop
    insert into public.tentativas_login as t (chave, falhas, ultima_falha)
    values (k, 1, now())
    on conflict (chave) do update
      set falhas = case when t.ultima_falha < now() - janela then 1 else t.falhas + 1 end,
          ultima_falha = now();
  end loop;
  -- Limpeza oportunista do que já expirou.
  delete from public.tentativas_login where ultima_falha < now() - janela;
end $$;

revoke all on function public.verificar_login(text, text) from public, anon, authenticated;
revoke all on function public.registrar_login(text, text, boolean) from public, anon, authenticated;
revoke all on function public._espera_por_falhas(integer) from public, anon, authenticated;
grant execute on function public.verificar_login(text, text), public.registrar_login(text, text, boolean) to service_role;

-- =====================================================================
-- Consumo do Cloudflare: registro e alertas internos (50%, 75%, 90%)
-- =====================================================================
create function public.registrar_uso_cloudflare(p_dia date, p_requisicoes integer, p_limite integer default 100000)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  u public.uso_cloudflare;
  pct numeric;
  marco integer;
begin
  insert into public.uso_cloudflare as x (dia, requisicoes, limite)
  values (p_dia, p_requisicoes, p_limite)
  on conflict (dia) do update set requisicoes = excluded.requisicoes, limite = excluded.limite, atualizado_em = now()
  returning * into u;

  pct := round(100.0 * u.requisicoes / u.limite, 1);

  foreach marco in array array[50, 75, 90] loop
    if pct >= marco and not (case marco when 50 then u.alerta_50 when 75 then u.alerta_75 else u.alerta_90 end) then
      insert into public.notificacoes (destinatario_id, tipo, titulo, link)
      select p.user_id, 'uso_cloudflare',
             format('Consumo do Cloudflare em %s%% do limite gratuito de hoje', marco),
             '/painel/admin'
      from public.perfis p where p.papel = 'admin';
      update public.uso_cloudflare
         set alerta_50 = alerta_50 or marco = 50,
             alerta_75 = alerta_75 or marco = 75,
             alerta_90 = alerta_90 or marco = 90
       where dia = p_dia;
    end if;
  end loop;

  return jsonb_build_object('percentual', pct, 'modo_economia', pct >= 90);
end $$;

-- Para qualquer usuário logado: só diz se o painel deve economizar requisições.
create function public.modo_economia() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((
    select 100.0 * u.requisicoes / u.limite >= 90
    from public.uso_cloudflare u
    where u.dia = (now() at time zone 'utc')::date
  ), false)
$$;

revoke all on function public.registrar_uso_cloudflare(date, integer, integer) from public, anon, authenticated;
grant execute on function public.registrar_uso_cloudflare(date, integer, integer) to service_role;
revoke all on function public.modo_economia() from public, anon;
grant execute on function public.modo_economia() to authenticated, service_role;

-- =====================================================================
-- Criação de administradoras: só pelo SQL Editor do Supabase (papel postgres).
-- Nenhuma senha passa por aqui: a conta é criada antes, no painel do Supabase.
-- =====================================================================
create function public.promover_admin(p_email text, p_nome text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid;
begin
  select id into uid from auth.users where lower(email) = lower(p_email);
  if uid is null then
    raise exception 'usuario_nao_encontrado: crie a conta em Authentication > Users primeiro';
  end if;
  insert into public.perfis (user_id, papel, nome, precisa_trocar_senha)
  values (uid, 'admin', p_nome, false)
  on conflict (user_id) do update set papel = 'admin', cliente_id = null, nome = excluded.nome;
end $$;
revoke all on function public.promover_admin(text, text) from public, anon, authenticated, service_role;
