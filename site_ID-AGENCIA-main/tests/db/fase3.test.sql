-- Fase 3: estratégias (rascunho x publicado) e cronograma (pgTAP).
begin;
select plan(13);
do $$
declare r record;
begin
  for r in select c.relname, c.relkind from pg_class c where c.relnamespace = pg_my_temp_schema() loop
    if r.relkind = 'S' then execute format('grant all on sequence pg_temp.%I to anon, authenticated, service_role', r.relname);
    elsif r.relkind = 'r' then execute format('grant all on table pg_temp.%I to anon, authenticated, service_role', r.relname); end if;
  end loop;
end $$;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000d0da', 'duda@teste.local'),
  ('00000000-0000-0000-0000-00000000000a', 'a@teste.local');
insert into public.clientes (id, nome_empresa) values ('aaaaaaaa-0000-0000-0000-000000000000', 'Empresa A');
select public.promover_admin('duda@teste.local', 'Duda');
insert into public.perfis (user_id, papel, cliente_id) values ('00000000-0000-0000-0000-00000000000a', 'cliente', 'aaaaaaaa-0000-0000-0000-000000000000');
insert into public.estrategia_rascunhos (cliente_id, tipo, html) values ('aaaaaaaa-0000-0000-0000-000000000000', 'brandbook', '<p>rascunho</p>');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated","aal":"aal1"}', true);
select is((select count(*) from public.estrategia_rascunhos)::int, 0, 'cliente não lê rascunhos');
select throws_ok($q$insert into public.estrategia_rascunhos (cliente_id, tipo, html) values ('aaaaaaaa-0000-0000-0000-000000000000', 'diagnostico', '<p>x</p>')$q$, '42501', null, 'cliente não grava rascunho');
select throws_ok($q$select public.publicar_estrategia('aaaaaaaa-0000-0000-0000-000000000000', 'brandbook')$q$, '42501', 'apenas_admin', 'cliente não publica');
select is((select count(*) from public.estrategia_versoes)::int, 0, 'cliente não lê versões');
select results_eq($q$with u as (update public.atividades set status = 'concluida' returning 1) select count(*)::int from u$q$, array[0], 'cliente não altera atividades (RLS filtra)');
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000d0da","role":"authenticated","aal":"aal1"}', true);
select throws_ok($q$select public.publicar_estrategia('aaaaaaaa-0000-0000-0000-000000000000', 'brandbook')$q$, '42501', 'apenas_admin', 'admin em aal1 não publica');
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000d0da","role":"authenticated","aal":"aal2"}', true);
select throws_ok($q$select public.publicar_estrategia('aaaaaaaa-0000-0000-0000-000000000000', 'diagnostico')$q$, 'P0001', 'sem_rascunho', 'não publica sem rascunho');
select lives_ok($q$select public.publicar_estrategia('aaaaaaaa-0000-0000-0000-000000000000', 'brandbook')$q$, 'admin publica');
select is((select count(*) from public.estrategia_versoes)::int, 1, 'publicação gera versão');
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated","aal":"aal1"}', true);
select is((select html from public.estrategias where tipo = 'brandbook'), '<p>rascunho</p>', 'cliente vê o publicado');
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000d0da","role":"authenticated","aal":"aal2"}', true);
select lives_ok($q$select public.despublicar_estrategia('aaaaaaaa-0000-0000-0000-000000000000', 'brandbook')$q$, 'admin despublica');
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated","aal":"aal1"}', true);
select is((select count(*) from public.estrategias)::int, 0, 'despublicada some para o cliente');
reset role;
select ok(exists (select 1 from public.estrategia_versoes), 'versões continuam guardadas');

select * from finish();
rollback;
