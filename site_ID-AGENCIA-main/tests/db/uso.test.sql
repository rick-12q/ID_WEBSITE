-- Alertas de consumo do Cloudflare: 50%, 75% e 90%, sem duplicar.
begin;
select plan(7);
do $$
declare r record;
begin
  for r in select c.relname, c.relkind from pg_class c where c.relnamespace = pg_my_temp_schema() loop
    if r.relkind = 'S' then execute format('grant all on sequence pg_temp.%I to authenticated, service_role', r.relname);
    elsif r.relkind = 'r' then execute format('grant all on table pg_temp.%I to authenticated, service_role', r.relname); end if;
  end loop;
end $$;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000d0da', 'duda@teste.local'),
  ('00000000-0000-0000-0000-0000000015a0', 'isa@teste.local');
select public.promover_admin('duda@teste.local', 'Duda');
select public.promover_admin('isa@teste.local', 'Isa');

set local role service_role;
select is((public.registrar_uso_cloudflare((now() at time zone 'utc')::date, 40000) ->> 'percentual')::numeric, 40.0, '40%: registra sem alerta');
select is((select count(*) from public.notificacoes where tipo = 'uso_cloudflare'), 0::bigint, '40%: nenhum alerta');
select public.registrar_uso_cloudflare((now() at time zone 'utc')::date, 51000);
select is((select count(*) from public.notificacoes where tipo = 'uso_cloudflare'), 2::bigint, '51%: um alerta para cada admin');
select public.registrar_uso_cloudflare((now() at time zone 'utc')::date, 55000);
select is((select count(*) from public.notificacoes where tipo = 'uso_cloudflare'), 2::bigint, '55%: não duplica o alerta de 50%');
select is((public.registrar_uso_cloudflare((now() at time zone 'utc')::date, 91000) ->> 'modo_economia')::boolean, true, '91%: liga o modo economia');
select is((select count(*) from public.notificacoes where tipo = 'uso_cloudflare'), 6::bigint, '91%: alertas de 75% e 90% enviados de uma vez');
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000015a0","role":"authenticated","aal":"aal1"}', true);
select is(public.modo_economia(), true, 'qualquer usuário logado sabe que o painel deve economizar');
reset role;

select * from finish();
rollback;
