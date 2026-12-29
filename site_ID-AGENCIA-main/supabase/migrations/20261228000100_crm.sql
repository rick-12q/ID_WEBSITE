-- =====================================================================
-- Plataforma ID · CRM ID (dez/2026)
-- Funil de vendas, follow-up com cadências, carteira e Jornada ID (CS).
-- Acesso EXCLUSIVO da equipe ID (papel admin). Clientes não enxergam nada.
--
-- Migração ADITIVA: só cria objetos novos. Rodar inteira, uma vez, no SQL Editor do Supabase.
-- =====================================================================

create table public.crm_leads (
  id uuid primary key default gen_random_uuid(),
  -- Vendas
  empresa text check (char_length(empresa) <= 200),
  contato text check (char_length(contato) <= 200),
  segmento text check (char_length(segmento) <= 100),
  whatsapp text check (whatsapp ~ '^[0-9]{8,15}$'),
  instagram text check (instagram ~ '^[A-Za-z0-9._]{1,60}$'),
  email text check (char_length(email) <= 254),
  origem text check (char_length(origem) <= 60),
  indicado_por text check (char_length(indicado_por) <= 200),
  servico text check (char_length(servico) <= 100),
  valor_mensal numeric(12, 2) check (valor_mensal >= 0 and valor_mensal < 10000000),
  responsavel text not null default 'equipe' check (responsavel in ('isa', 'duda', 'socias', 'equipe')),
  etapa text not null default 'lead' check (etapa in ('lead', 'contato', 'reuniao', 'proposta', 'negociacao', 'ganho', 'perdido')),
  etapa_em date not null default ((now() at time zone 'America/Sao_Paulo')::date),
  primeiro_contato_em date,
  ultimo_contato_em date,
  ganho_em date,
  voltou_em date,
  perdido_em date,
  proximo_followup date,
  aguardando_desde timestamptz,
  cad_modo text not null default 'auto' check (cad_modo in ('auto', 'fria', 'reativacao', 'proposta', 'off')),
  cad_trilha text check (cad_trilha in ('fria', 'reativacao', 'proposta')),
  cad_inicio date,
  cad_passo smallint not null default 0 check (cad_passo between 0 and 20),
  cad_estado text not null default 'parada' check (cad_estado in ('parada', 'ativa', 'pausada', 'encerrada')),
  observacoes text check (char_length(observacoes) <= 20000),
  -- CS · Jornada ID (preenchido quando o lead vira Ganho)
  cs_etapa text check (cs_etapa in ('onboarding', 'ativo', 'conversa', 'renovado', 'upgrade', 'churn')),
  cs_etapa_em date,
  cs_servico text check (cs_servico in ('sm360', 'sm', 'consultoria', 'videos', 'outro')),
  cs_plano text check (char_length(cs_plano) <= 100),
  cs_inicio date,
  cs_renovacao date,
  cs_valor_proposto numeric(12, 2) check (cs_valor_proposto >= 0 and cs_valor_proposto < 10000000),
  cs_ultima_indicacao date,
  cs_proximo_passo text check (char_length(cs_proximo_passo) <= 300),
  cs_proximo_passo_em date,
  cs_pausado boolean not null default false,
  cs_motivo_churn text check (cs_motivo_churn in ('preco', 'resultado', 'fornecedor', 'internalizou', 'fechou')),
  cs_churn_em date,
  cs_implantacao jsonb not null default '{}'::jsonb check (jsonb_typeof(cs_implantacao) = 'object' and pg_column_size(cs_implantacao) < 20000),
  cs_ciclo jsonb not null default '{}'::jsonb check (jsonb_typeof(cs_ciclo) = 'object' and pg_column_size(cs_ciclo) < 60000),
  -- Controle: versão para nunca sobrescrever a alteração de outra pessoa
  versao integer not null default 1,
  criado_por uuid references auth.users (id) on delete set null default auth.uid(),
  atualizado_por uuid references auth.users (id) on delete set null default auth.uid(),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  check (coalesce(empresa, '') <> '' or coalesce(contato, '') <> '')
);
create index crm_leads_etapa on public.crm_leads (etapa);
create index crm_leads_followup on public.crm_leads (proximo_followup);

-- Histórico de contatos (e linhas automáticas do CS, marcadas como sistema)
create table public.crm_contatos (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.crm_leads (id) on delete cascade,
  dia date not null,
  texto text not null check (char_length(texto) between 1 and 5000),
  por text not null default 'equipe' check (por in ('isa', 'duda', 'socias', 'equipe')),
  resposta text check (resposta in ('nao', 'ok', 'espera')),
  sistema boolean not null default false,
  print_path text check (print_path ~ '^[0-9a-f-]{36}/[A-Za-z0-9._-]{1,120}$'),
  criado_por uuid references auth.users (id) on delete set null default auth.uid(),
  criado_em timestamptz not null default now(),
  editado_em timestamptz
);
create index crm_contatos_lead on public.crm_contatos (lead_id, dia desc, criado_em desc);

-- Mudanças de etapa (vendas e CS): base dos indicadores do período
create table public.crm_etapas_log (
  id bigint generated always as identity primary key,
  lead_id uuid not null references public.crm_leads (id) on delete cascade,
  funil text not null check (funil in ('vendas', 'cs')),
  de text,
  para text not null,
  dia date not null,
  criado_por uuid references auth.users (id) on delete set null default auth.uid(),
  criado_em timestamptz not null default now()
);
create index crm_etapas_log_dia on public.crm_etapas_log (dia desc);
create index crm_etapas_log_lead on public.crm_etapas_log (lead_id);

-- Quem alterou por último fica gravado; a versão sobe a cada gravação.
create function public.crm_carimbar()
returns trigger
language plpgsql set search_path = '' as $$
begin
  new.atualizado_em := now();
  new.atualizado_por := auth.uid();
  if tg_op = 'UPDATE' then new.versao := old.versao + 1; end if;
  return new;
end $$;
create trigger crm_leads_carimbo before insert or update on public.crm_leads
  for each row execute function public.crm_carimbar();

-- Só a equipe ID (admin) lê e escreve. Nenhum acesso para clientes nem anônimos.
alter table public.crm_leads enable row level security;
alter table public.crm_contatos enable row level security;
alter table public.crm_etapas_log enable row level security;

create policy crm_leads_equipe on public.crm_leads for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy crm_contatos_equipe on public.crm_contatos for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy crm_etapas_log_equipe on public.crm_etapas_log for all to authenticated using (public.is_admin()) with check (public.is_admin());

revoke all on public.crm_leads, public.crm_contatos, public.crm_etapas_log from anon, public;
grant select, insert, update, delete on public.crm_leads, public.crm_contatos to authenticated;
grant select, insert on public.crm_etapas_log to authenticated;
revoke all on function public.crm_carimbar() from public, anon, authenticated;

-- Prints das conversas (bucket privado, só equipe)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('crm-prints', 'crm-prints', false, 1572864, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy crm_prints_ler on storage.objects for select to authenticated using (bucket_id = 'crm-prints' and public.is_admin());
create policy crm_prints_inserir on storage.objects for insert to authenticated with check (bucket_id = 'crm-prints' and public.is_admin());
create policy crm_prints_excluir on storage.objects for delete to authenticated using (bucket_id = 'crm-prints' and public.is_admin());
