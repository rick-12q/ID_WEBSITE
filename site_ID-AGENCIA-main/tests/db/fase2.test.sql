-- Fase 2: acessos, exclusão protegida, limites, logos (pgTAP).
begin;
select plan(24);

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
  ('00000000-0000-0000-0000-00000000000a', 'a@teste.local'),
  ('00000000-0000-0000-0000-00000000000b', 'b@teste.local'),
  ('00000000-0000-0000-0000-0000000000ff', 'novo@teste.local');
insert into public.clientes (id, nome_empresa) values
  ('aaaaaaaa-0000-0000-0000-000000000000', 'Empresa A'),
  ('bbbbbbbb-0000-0000-0000-000000000000', 'Empresa B'),
  ('eeeeeeee-0000-0000-0000-000000000000', 'Sem dados');
select public.promover_admin('duda@teste.local', 'Duda');
insert into public.perfis (user_id, papel, cliente_id) values
  ('00000000-0000-0000-0000-00000000000a', 'cliente', 'aaaaaaaa-0000-0000-0000-000000000000');
insert into public.atividades (cliente_id, titulo, data) values ('aaaaaaaa-0000-0000-0000-000000000000', 'Gravação', current_date + 2);
insert into storage.objects (bucket_id, name) values
  ('logos', 'aaaaaaaa-0000-0000-0000-000000000000/logo.png'),
  ('logos', 'bbbbbbbb-0000-0000-0000-000000000000/logo.png');

-- Bucket configurado: privado, 2 MB, só imagens
select is((select public from storage.buckets where id = 'logos'), false, 'bucket de logos é privado');
select is((select file_size_limit from storage.buckets where id = 'logos'), 2097152::bigint, 'limite de 2 MB');

-- Superusuário (SQL Editor) também não exclui cliente com dados por engano
select throws_ok($q$delete from public.clientes where id = 'aaaaaaaa-0000-0000-0000-000000000000'$q$, 'P0001', 'cliente_com_dados', 'gatilho impede exclusão com dados');

-- Anônimo
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select throws_ok($q$select public.vincular_acesso_cliente('00000000-0000-0000-0000-0000000000ff','bbbbbbbb-0000-0000-0000-000000000000','x')$q$, '42501', null, 'anônimo não vincula acesso');
select throws_ok($q$select public.registrar_acao('x', 1, 60)$q$, '42501', null, 'anônimo não registra ação');
select throws_ok($q$select * from public.limites_acao$q$, '42501', null, 'anônimo não lê limites');
reset role;

-- Cliente A
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated","aal":"aal1"}', true);
select throws_ok($q$select public.vincular_acesso_cliente('00000000-0000-0000-0000-0000000000ff','bbbbbbbb-0000-0000-0000-000000000000','x')$q$, '42501', 'apenas_admin', 'cliente não vincula acesso');
select throws_ok($q$select public.exigir_troca_de_senha('bbbbbbbb-0000-0000-0000-000000000000')$q$, '42501', 'apenas_admin', 'cliente não força troca de senha');
select throws_ok($q$select public.excluir_cliente_sem_dados('eeeeeeee-0000-0000-0000-000000000000')$q$, '42501', 'apenas_admin', 'cliente não exclui cliente');
select is((select count(*) from public.acesso_do_cliente('aaaaaaaa-0000-0000-0000-000000000000'))::int, 0, 'cliente não vê dados de acesso');
select is(public.resumo_admin(), null, 'cliente não recebe resumo de admin');
select is((public.resumo_cliente() ->> 'atividades_semana')::int, 1, 'resumo do cliente conta só as dele');
select is((select count(*) from storage.objects where bucket_id = 'logos')::int, 1, 'cliente vê só a própria logo');
select throws_ok($q$insert into storage.objects (bucket_id, name) values ('logos', 'aaaaaaaa-0000-0000-0000-000000000000/x.png')$q$, '42501', null, 'cliente não envia logo');
select ok(public.registrar_acao('teste', 2, 600) and public.registrar_acao('teste', 2, 600), 'limite permite até o máximo');
select ok(not public.registrar_acao('teste', 2, 600), 'limite bloqueia acima do máximo');
reset role;

-- Admin sem MFA (aal1): nada
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000d0da","role":"authenticated","aal":"aal1"}', true);
select throws_ok($q$select public.vincular_acesso_cliente('00000000-0000-0000-0000-0000000000ff','bbbbbbbb-0000-0000-0000-000000000000','x')$q$, '42501', 'apenas_admin', 'admin em aal1 não vincula acesso');
select is(public.resumo_admin(), null, 'admin em aal1 não recebe resumo');
reset role;

-- Admin com MFA (aal2)
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000d0da","role":"authenticated","aal":"aal2"}', true);
select lives_ok($q$select public.vincular_acesso_cliente('00000000-0000-0000-0000-0000000000ff','bbbbbbbb-0000-0000-0000-000000000000','Bia')$q$, 'admin vincula acesso');
select throws_ok($q$select public.vincular_acesso_cliente('00000000-0000-0000-0000-00000000000b','bbbbbbbb-0000-0000-0000-000000000000','x')$q$, 'P0001', 'cliente_ja_tem_acesso', 'um acesso por cliente');
select throws_ok($q$select public.vincular_acesso_cliente('00000000-0000-0000-0000-00000000d0da','eeeeeeee-0000-0000-0000-000000000000','x')$q$, 'P0001', 'usuario_ja_vinculado', 'não transforma admin em cliente');
select is((select email from public.acesso_do_cliente('bbbbbbbb-0000-0000-0000-000000000000')), 'novo@teste.local', 'admin vê o e-mail do acesso');
select throws_ok($q$select public.excluir_cliente_sem_dados('aaaaaaaa-0000-0000-0000-000000000000')$q$, 'P0001', 'cliente_com_dados', 'não exclui cliente com dados');
select lives_ok($q$select public.excluir_cliente_sem_dados('eeeeeeee-0000-0000-0000-000000000000')$q$, 'exclui cliente sem dados');
reset role;

select * from finish();
rollback;
