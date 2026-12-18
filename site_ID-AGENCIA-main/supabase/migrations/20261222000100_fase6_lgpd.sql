-- =====================================================================
-- Plataforma ID · Fase 6 · LGPD: resposta a solicitações e exportação de dados
-- Migração ADITIVA.
-- =====================================================================

alter table public.solicitacoes_titular
  add column if not exists resposta      text check (char_length(resposta) <= 2000),
  add column if not exists respondido_em timestamptz,
  add column if not exists respondido_por uuid references auth.users (id) on delete set null;

-- Admin responde e muda o status; o titular é avisado no painel.
create function public.responder_solicitacao(p_id uuid, p_status text, p_resposta text)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  titular uuid;
begin
  if not public.is_admin() then
    raise exception 'apenas_admin' using errcode = '42501';
  end if;
  if p_status not in ('aberta', 'em_analise', 'concluida') then
    raise exception 'status_invalido' using errcode = 'P0001';
  end if;
  update public.solicitacoes_titular
     set status = p_status,
         resposta = nullif(left(btrim(coalesce(p_resposta, '')), 2000), ''),
         respondido_em = now(),
         respondido_por = auth.uid()
   where id = p_id
  returning user_id into titular;
  if titular is null then
    raise exception 'item_inexistente' using errcode = 'P0002';
  end if;
  insert into public.notificacoes (destinatario_id, tipo, titulo, link)
  values (titular, 'solicitacao_respondida', 'Sua solicitação de privacidade foi atualizada', '/painel/cliente/privacidade');
end $$;
revoke all on function public.responder_solicitacao(uuid, text, text) from public, anon;
grant execute on function public.responder_solicitacao(uuid, text, text) to authenticated;

-- Lista para a equipe, com o e-mail do titular (só admin).
create function public.solicitacoes_para_equipe()
returns table (id uuid, tipo text, descricao text, status text, resposta text, criado_em timestamptz,
               respondido_em timestamptz, email text, nome text, nome_empresa text)
language sql stable security definer set search_path = '' as $$
  select s.id, s.tipo, s.descricao, s.status, s.resposta, s.criado_em, s.respondido_em,
         u.email::text, p.nome, c.nome_empresa
    from public.solicitacoes_titular s
    join auth.users u on u.id = s.user_id
    left join public.perfis p on p.user_id = s.user_id
    left join public.clientes c on c.id = p.cliente_id
   where public.is_admin()
   order by (s.status = 'concluida'), s.criado_em desc
   limit 500
$$;
revoke all on function public.solicitacoes_para_equipe() from public, anon;
grant execute on function public.solicitacoes_para_equipe() to authenticated;

-- Exportação dos dados de um cliente (portabilidade/acesso, LGPD art. 18).
-- INVOKER: a RLS decide. O cliente exporta só o que já pode ver (sem notas internas
-- nem rascunhos); a admin exporta o cliente escolhido.
create function public.exportar_dados_cliente(p_cliente_id uuid)
returns jsonb
language sql stable security invoker set search_path = '' as $$
  select case when not exists (select 1 from public.clientes where id = p_cliente_id) then null else jsonb_build_object(
    'gerado_em', now(),
    'cliente', (select to_jsonb(c) - 'logo_path' from public.clientes c where c.id = p_cliente_id),
    'atividades', coalesce((select jsonb_agg(to_jsonb(a) order by a.data) from public.atividades a where a.cliente_id = p_cliente_id), '[]'),
    'estrategias_publicadas', coalesce((select jsonb_agg(jsonb_build_object('tipo', e.tipo, 'publicado_em', e.publicado_em, 'html', e.html))
                                          from public.estrategias e where e.cliente_id = p_cliente_id and e.publicado), '[]'),
    'metricas', coalesce((select jsonb_agg(to_jsonb(m) order by m.mes) from public.metricas m where m.cliente_id = p_cliente_id), '[]'),
    'conteudos', coalesce((select jsonb_agg(to_jsonb(x) order by x.mes, x.data_prevista) from public.conteudos x where x.cliente_id = p_cliente_id), '[]'),
    'roteiros', coalesce((select jsonb_agg(to_jsonb(r) order by r.criado_em) from public.roteiros r where r.cliente_id = p_cliente_id), '[]'),
    'avaliacoes', coalesce((select jsonb_agg(to_jsonb(v) - 'autor_id' order by v.criado_em) from public.avaliacoes v where v.cliente_id = p_cliente_id), '[]'),
    'comentarios', coalesce((select jsonb_agg(to_jsonb(k) - 'autor_id' order by k.criado_em) from public.comentarios k where k.cliente_id = p_cliente_id), '[]'),
    'historico', coalesce((select jsonb_agg(to_jsonb(h) - 'autor_id' order by h.criado_em) from public.historico h where h.cliente_id = p_cliente_id), '[]')
  ) end
$$;
revoke all on function public.exportar_dados_cliente(uuid) from public, anon;
grant execute on function public.exportar_dados_cliente(uuid) to authenticated;
