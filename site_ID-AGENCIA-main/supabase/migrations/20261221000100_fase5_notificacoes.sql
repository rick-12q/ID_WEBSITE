-- =====================================================================
-- Plataforma ID · Fase 5 · Notificações internas, lembretes e dashboards
-- Migração ADITIVA. Sem e-mail (decisão de custo zero): só notificações no painel.
-- =====================================================================

-- Envia para o(s) acesso(s) do cliente.
create function public.notificar_cliente(p_cliente_id uuid, p_tipo text, p_titulo text, p_link text)
returns void
language sql security definer set search_path = '' as $$
  insert into public.notificacoes (destinatario_id, cliente_id, tipo, titulo, link)
  select p.user_id, p_cliente_id, p_tipo, left(p_titulo, 200), p_link
    from public.perfis p
    join public.clientes c on c.id = p.cliente_id and c.status = 'ativo'
   where p.cliente_id = p_cliente_id and p.papel = 'cliente'
$$;
revoke all on function public.notificar_cliente(uuid, text, text, text) from public, anon, authenticated;

-- Envia para as administradoras (menos quem fez a ação).
create function public.notificar_admins(p_cliente_id uuid, p_tipo text, p_titulo text, p_link text)
returns void
language sql security definer set search_path = '' as $$
  insert into public.notificacoes (destinatario_id, cliente_id, tipo, titulo, link)
  select p.user_id, p_cliente_id, p_tipo, left(p_titulo, 200), p_link
    from public.perfis p
   where p.papel = 'admin' and p.user_id is distinct from auth.uid()
$$;
revoke all on function public.notificar_admins(uuid, text, text, text) from public, anon, authenticated;

create function public.nome_do_cliente(p_cliente_id uuid) returns text
language sql stable security definer set search_path = '' as $$
  select nome_empresa from public.clientes where id = p_cliente_id
$$;
revoke all on function public.nome_do_cliente(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- Gatilhos de notificação
-- ---------------------------------------------------------------------
create function public.notificar_eventos() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  admin_link text;
begin
  if tg_table_name = 'conteudos' then
    if tg_op = 'INSERT' then
      perform public.notificar_cliente(new.cliente_id, 'conteudo_novo', 'Novo vídeo para aprovar: ' || new.titulo, '/painel/cliente/conteudo');
    elsif new.versao > old.versao then
      perform public.notificar_cliente(new.cliente_id, 'conteudo_versao', 'Nova versão para aprovar: ' || new.titulo, '/painel/cliente/conteudo');
    end if;
  elsif tg_table_name = 'roteiros' then
    if tg_op = 'INSERT' then
      perform public.notificar_cliente(new.cliente_id, 'roteiro_novo', 'Novo roteiro para aprovar: ' || new.titulo, '/painel/cliente/roteiros');
    elsif new.versao > old.versao then
      perform public.notificar_cliente(new.cliente_id, 'roteiro_versao', 'Nova versão de roteiro: ' || new.titulo, '/painel/cliente/roteiros');
    end if;
  elsif tg_table_name = 'atividades' then
    perform public.notificar_cliente(new.cliente_id, 'atividade_nova',
      'Nova atividade no cronograma: ' || new.titulo || ' (' || to_char(new.data, 'DD/MM') || ')', '/painel/cliente/cronograma');
  elsif tg_table_name = 'estrategias' then
    if new.publicado and (tg_op = 'INSERT' or new.publicado_em is distinct from old.publicado_em) then
      perform public.notificar_cliente(new.cliente_id, 'estrategia_publicada',
        case new.tipo when 'brandbook' then 'Seu Brandbook foi publicado' else 'Seu Diagnóstico ID foi publicado' end, '/painel/cliente/estrategias');
    end if;
  elsif tg_table_name = 'metricas' then
    perform public.notificar_cliente(new.cliente_id, 'metricas',
      'Métricas de ' || to_char(new.mes, 'MM/YYYY') || ' disponíveis', '/painel/cliente/metricas');
  elsif tg_table_name = 'avaliacoes' then
    admin_link := '/painel/admin/clientes/' || new.cliente_id || case when new.conteudo_id is not null then '/conteudo' else '/roteiros' end;
    perform public.notificar_admins(new.cliente_id, 'avaliacao_' || new.decisao,
      public.nome_do_cliente(new.cliente_id) || case when new.decisao = 'aprovado' then ' aprovou ' else ' pediu ajustes em ' end
      || case when new.conteudo_id is not null then 'um vídeo' else 'um roteiro' end, admin_link);
  elsif tg_table_name = 'comentarios' then
    if coalesce(current_setting('app.comentario_de_avaliacao', true), '') = 'sim' then
      return new; -- a avaliação já notificou
    end if;
    if exists (select 1 from public.perfis where user_id = new.autor_id and papel = 'admin') then
      perform public.notificar_cliente(new.cliente_id, 'comentario', 'A equipe ID comentou em ' ||
        case when new.conteudo_id is not null then 'um vídeo' else 'um roteiro' end,
        case when new.conteudo_id is not null then '/painel/cliente/conteudo' else '/painel/cliente/roteiros' end);
    else
      perform public.notificar_admins(new.cliente_id, 'comentario', public.nome_do_cliente(new.cliente_id) || ' comentou em ' ||
        case when new.conteudo_id is not null then 'um vídeo' else 'um roteiro' end,
        '/painel/admin/clientes/' || new.cliente_id || case when new.conteudo_id is not null then '/conteudo' else '/roteiros' end);
    end if;
  elsif tg_table_name = 'solicitacoes_titular' then
    perform public.notificar_admins(null, 'solicitacao_titular', 'Nova solicitação de privacidade (LGPD)', '/painel/admin/privacidade');
  end if;
  return new;
end $$;
revoke all on function public.notificar_eventos() from public, anon, authenticated;

create trigger conteudos_notificar after insert or update on public.conteudos for each row execute function public.notificar_eventos();
create trigger roteiros_notificar after insert or update on public.roteiros for each row execute function public.notificar_eventos();
create trigger atividades_notificar after insert on public.atividades for each row execute function public.notificar_eventos();
create trigger estrategias_notificar after insert or update on public.estrategias for each row execute function public.notificar_eventos();
create trigger metricas_notificar after insert on public.metricas for each row execute function public.notificar_eventos();
create trigger avaliacoes_notificar after insert on public.avaliacoes for each row execute function public.notificar_eventos();
create trigger comentarios_notificar after insert on public.comentarios for each row execute function public.notificar_eventos();
create trigger solicitacoes_notificar after insert on public.solicitacoes_titular for each row execute function public.notificar_eventos();

-- ---------------------------------------------------------------------
-- Lembretes de compromissos (próximas 48 h). Idempotente: cada atividade
-- gera um lembrete só uma vez. Chamado quando o painel busca notificações
-- (sem cron pago); o Worker de monitoramento também pode chamar de hora em hora.
-- ---------------------------------------------------------------------
create table public.lembretes_enviados (
  atividade_id uuid primary key references public.atividades (id) on delete cascade,
  enviado_em   timestamptz not null default now()
);
alter table public.lembretes_enviados enable row level security;
revoke all on public.lembretes_enviados from anon, authenticated;

create function public.gerar_lembretes() returns integer
language plpgsql security definer set search_path = '' as $$
declare
  a record;
  n integer := 0;
begin
  for a in
    select at.id, at.cliente_id, at.titulo, at.data, at.horario
      from public.atividades at
      join public.clientes c on c.id = at.cliente_id and c.status = 'ativo'
     where at.status in ('a_fazer', 'em_andamento')
       and at.data between (now() at time zone 'America/Sao_Paulo')::date and (now() at time zone 'America/Sao_Paulo')::date + 2
       and not exists (select 1 from public.lembretes_enviados l where l.atividade_id = at.id)
     limit 200
  loop
    insert into public.lembretes_enviados (atividade_id) values (a.id) on conflict do nothing;
    if found then
      perform public.notificar_cliente(a.cliente_id, 'lembrete', 'Em breve: ' || a.titulo || ' (' || to_char(a.data, 'DD/MM')
        || coalesce(' às ' || to_char(a.horario, 'HH24:MI'), '') || ')', '/painel/cliente/cronograma');
      insert into public.notificacoes (destinatario_id, cliente_id, tipo, titulo, link)
      select p.user_id, a.cliente_id, 'lembrete', left('Em breve: ' || a.titulo || ' · ' || public.nome_do_cliente(a.cliente_id)
        || ' (' || to_char(a.data, 'DD/MM') || ')', 200), '/painel/admin/clientes/' || a.cliente_id || '/cronograma'
        from public.perfis p where p.papel = 'admin';
      n := n + 1;
    end if;
  end loop;
  return n;
end $$;
revoke all on function public.gerar_lembretes() from public, anon;
grant execute on function public.gerar_lembretes() to authenticated, service_role;

-- Marcar como lidas (todas ou uma lista), sempre só as próprias.
create function public.marcar_notificacoes_lidas(p_ids uuid[] default null) returns integer
language sql security invoker set search_path = '' as $$
  with u as (
    update public.notificacoes set lida_em = now()
     where destinatario_id = auth.uid() and lida_em is null
       and (p_ids is null or id = any (p_ids))
    returning 1)
  select count(*)::integer from u
$$;
revoke all on function public.marcar_notificacoes_lidas(uuid[]) from public, anon;
grant execute on function public.marcar_notificacoes_lidas(uuid[]) to authenticated;

-- ---------------------------------------------------------------------
-- Dashboards completos (substituem as versões da Fase 2; continuam INVOKER)
-- ---------------------------------------------------------------------
create or replace function public.resumo_admin()
returns jsonb
language sql stable security invoker set search_path = '' as $$
  select case when not public.is_admin() then null else jsonb_build_object(
    'clientes_ativos',     (select count(*) from public.clientes where status = 'ativo'),
    'clientes_suspensos',  (select count(*) from public.clientes where status = 'suspenso'),
    'clientes_sem_acesso', (select count(*) from public.clientes c where c.status = 'ativo'
                              and not exists (select 1 from public.perfis p where p.cliente_id = c.id)),
    'conteudos_pendentes', (select count(*) from public.conteudos where status = 'pendente'),
    'conteudos_aprovados', (select count(*) from public.conteudos where status = 'aprovado'),
    'conteudos_ajustes',   (select count(*) from public.conteudos where status = 'ajustes'),
    'roteiros_pendentes',  (select count(*) from public.roteiros where status = 'pendente'),
    'roteiros_ajustes',    (select count(*) from public.roteiros where status = 'ajustes'),
    'atividades_andamento',(select count(*) from public.atividades where status = 'em_andamento'),
    'atividades_semana',   (select count(*) from public.atividades
                              where data between current_date and current_date + 7
                                and status not in ('concluida', 'cancelada')),
    'proximos_compromissos', coalesce((select jsonb_agg(x order by x.data, x.horario nulls last) from (
        select a.id, a.titulo, a.data, a.horario, a.categoria, a.cliente_id, c.nome_empresa
          from public.atividades a join public.clientes c on c.id = a.cliente_id
         where a.data >= current_date and a.status in ('a_fazer', 'em_andamento') and c.status = 'ativo'
         order by a.data, a.horario nulls last limit 8) x), '[]'::jsonb),
    'avaliacoes_recentes', coalesce((select jsonb_agg(x order by x.criado_em desc) from (
        select v.id, v.decisao, v.comentario, v.criado_em, v.cliente_id, c.nome_empresa,
               coalesce(co.titulo, r.titulo) as titulo, case when v.conteudo_id is not null then 'conteudo' else 'roteiro' end as tipo
          from public.avaliacoes v
          join public.clientes c on c.id = v.cliente_id
          left join public.conteudos co on co.id = v.conteudo_id
          left join public.roteiros r on r.id = v.roteiro_id
         order by v.criado_em desc limit 8) x), '[]'::jsonb)
  ) end
$$;

create or replace function public.resumo_cliente()
returns jsonb
language sql stable security invoker set search_path = '' as $$
  select case when public.meu_cliente_id() is null then null else jsonb_build_object(
    'conteudos_pendentes', (select count(*) from public.conteudos where cliente_id = public.meu_cliente_id() and status = 'pendente'),
    'conteudos_aprovados', (select count(*) from public.conteudos where cliente_id = public.meu_cliente_id() and status = 'aprovado'),
    'ajustes_solicitados', (select count(*) from public.conteudos where cliente_id = public.meu_cliente_id() and status = 'ajustes')
                         + (select count(*) from public.roteiros where cliente_id = public.meu_cliente_id() and status = 'ajustes'),
    'roteiros_pendentes',  (select count(*) from public.roteiros where cliente_id = public.meu_cliente_id() and status = 'pendente'),
    'atividades_semana',   (select count(*) from public.atividades where cliente_id = public.meu_cliente_id()
                              and data between current_date and current_date + 7
                              and status not in ('concluida', 'cancelada')),
    'proximas_atividades', coalesce((select jsonb_agg(a order by a.data, a.horario nulls last) from (
                              select id, titulo, data, horario, categoria, status from public.atividades
                               where cliente_id = public.meu_cliente_id() and data >= current_date
                                 and status not in ('concluida', 'cancelada')
                               order by data, horario nulls last limit 5) a), '[]'::jsonb),
    'atualizacoes', coalesce((select jsonb_agg(n order by n.criado_em desc) from (
                              select id, titulo, link, criado_em from public.notificacoes
                               where destinatario_id = auth.uid() order by criado_em desc limit 5) n), '[]'::jsonb)
  ) end
$$;
