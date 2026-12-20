-- =====================================================================
-- Plataforma ID · Capas de post, arquivos de roteiro, importação de métricas
-- e medição de consumo pelo próprio painel (dez/2026)
--
-- Migração ADITIVA: não apaga tabelas, colunas, dados nem políticas.
-- Rodar inteira, uma vez, no SQL Editor do Supabase.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Conteúdo mensal: capa estilo Instagram + links do Drive mais completos
--   capa_path        imagem enviada pela equipe (bucket privado "capas")
--   capa_pos         enquadramento vertical da capa na grade (0 = topo, 100 = base)
--   drive_resource_key  chave extra de links antigos do Drive (?resourcekey=)
--   drive_tipo       arquivo (vídeo/imagem), pasta (carrossel) ou documento do Google
-- ---------------------------------------------------------------------
alter table public.conteudos
  add column if not exists capa_path text check (capa_path ~ '^[0-9a-f-]{36}/[A-Za-z0-9._-]{1,120}$'),
  add column if not exists capa_pos smallint not null default 50 check (capa_pos between 0 and 100),
  add column if not exists drive_resource_key text check (drive_resource_key ~ '^[A-Za-z0-9_-]{1,120}$'),
  add column if not exists drive_tipo text not null default 'arquivo'
    check (drive_tipo in ('arquivo', 'pasta', 'documento', 'apresentacao', 'planilha'));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('capas', 'capas', false, 2097152, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do nothing;

-- Caminho: <cliente_id>/<arquivo>. Equipe envia; o cliente só lê as do próprio cliente.
create policy capas_ler on storage.objects for select to authenticated
  using (bucket_id = 'capas' and (
    public.is_admin() or (storage.foldername(name))[1] = public.meu_cliente_id()::text));
create policy capas_admin_inserir on storage.objects for insert to authenticated
  with check (bucket_id = 'capas' and public.is_admin());
create policy capas_admin_excluir on storage.objects for delete to authenticated
  using (bucket_id = 'capas' and public.is_admin());

-- ---------------------------------------------------------------------
-- Roteiros: arquivo original enviado (PDF, DOCX, TXT ou MD), até 10 MB
-- ---------------------------------------------------------------------
alter table public.roteiros
  add column if not exists arquivo_path text check (arquivo_path ~ '^[0-9a-f-]{36}/[A-Za-z0-9._-]{1,120}$'),
  add column if not exists arquivo_nome text check (char_length(arquivo_nome) between 1 and 200);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('roteiros', 'roteiros', false, 10485760,
        array['application/pdf', 'text/plain', 'text/markdown',
              'application/vnd.openxmlformats-officedocument.wordprocessingml.document'])
on conflict (id) do nothing;

create policy roteiros_arquivos_ler on storage.objects for select to authenticated
  using (bucket_id = 'roteiros' and (
    public.is_admin() or (storage.foldername(name))[1] = public.meu_cliente_id()::text));
create policy roteiros_arquivos_inserir on storage.objects for insert to authenticated
  with check (bucket_id = 'roteiros' and public.is_admin());
create policy roteiros_arquivos_excluir on storage.objects for delete to authenticated
  using (bucket_id = 'roteiros' and public.is_admin());

-- ---------------------------------------------------------------------
-- Métricas: nova origem para números importados de arquivo gerado por IA
-- (a equipe revisa antes de salvar). O valor não é usado nesta migração.
-- ---------------------------------------------------------------------
alter type public.origem_metrica add value if not exists 'arquivo_ia';

-- ---------------------------------------------------------------------
-- Consumo do Cloudflare medido pelo próprio painel.
-- Só as chamadas a /api/* contam no limite diário do plano Free (o site e
-- os arquivos do painel são estáticos e não contam). Cada chamada soma 1.
-- O Worker de monitoramento, se publicado, continua podendo gravar: vale
-- sempre o MAIOR dos dois números (nunca subestima).
-- ---------------------------------------------------------------------
create function public._alertar_uso_cloudflare(p_dia date)
returns numeric
language plpgsql security definer set search_path = '' as $$
declare
  u public.uso_cloudflare;
  pct numeric;
  marco integer;
begin
  select * into u from public.uso_cloudflare where dia = p_dia;
  if not found then return 0; end if;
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
  return pct;
end $$;

create or replace function public.registrar_uso_cloudflare(p_dia date, p_requisicoes integer, p_limite integer default 100000)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  pct numeric;
begin
  insert into public.uso_cloudflare as x (dia, requisicoes, limite)
  values (p_dia, p_requisicoes, p_limite)
  on conflict (dia) do update
    set requisicoes = greatest(x.requisicoes, excluded.requisicoes), limite = excluded.limite, atualizado_em = now();
  pct := public._alertar_uso_cloudflare(p_dia);
  return jsonb_build_object('percentual', pct, 'modo_economia', pct >= 90);
end $$;

-- Chamada pela camada /api (chave secreta) a cada requisição. Dia em UTC: é quando o Cloudflare zera (21h em Brasília).
create function public.contar_uso_cloudflare(p_quantidade integer default 1)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  hoje date := (now() at time zone 'utc')::date;
  total integer;
  lim integer;
begin
  if p_quantidade is null or p_quantidade < 1 or p_quantidade > 1000 then return; end if;
  insert into public.uso_cloudflare as x (dia, requisicoes)
  values (hoje, p_quantidade)
  on conflict (dia) do update set requisicoes = x.requisicoes + excluded.requisicoes, atualizado_em = now()
  returning requisicoes, limite into total, lim;
  -- Só confere os alertas quando cruza um marco (evita trabalho a cada chamada).
  if (100 * total / lim) >= 50 and (100 * (total - p_quantidade) / lim) < 90 then
    perform public._alertar_uso_cloudflare(hoje);
  end if;
end $$;

revoke all on function public._alertar_uso_cloudflare(date) from public, anon, authenticated;
revoke all on function public.registrar_uso_cloudflare(date, integer, integer) from public, anon, authenticated;
revoke all on function public.contar_uso_cloudflare(integer) from public, anon, authenticated;
grant execute on function public.registrar_uso_cloudflare(date, integer, integer), public.contar_uso_cloudflare(integer) to service_role;
