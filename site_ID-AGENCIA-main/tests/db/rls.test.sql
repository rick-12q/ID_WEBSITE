-- Testes de segurança do banco (pgTAP).
-- Cada bloco troca o papel e as claims do JWT, como o Supabase faz por requisição.
begin;
select plan(52);

-- pgTAP grava resultados em tabelas temporárias do superusuário: libera para os papéis de teste.
do $$
declare r record;
begin
  for r in select c.relname, c.relkind from pg_class c where c.relnamespace = pg_my_temp_schema() loop
    if r.relkind = 'S' then
      execute format('grant all on sequence pg_temp.%I to anon, authenticated, service_role', r.relname);
    elsif r.relkind = 'r' then
      execute format('grant all on table pg_temp.%I to anon, authenticated, service_role', r.relname);
    end if;
  end loop;
end $$;

-- ---------------------------------------------------------------
-- Dados de teste (como superusuário, que ignora a RLS)
-- ---------------------------------------------------------------
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000d0da', 'duda@teste.local'),
  ('00000000-0000-0000-0000-0000000015a0', 'isa@teste.local'),
  ('00000000-0000-0000-0000-00000000000a', 'cliente.a@teste.local'),
  ('00000000-0000-0000-0000-00000000000b', 'cliente.b@teste.local'),
  ('00000000-0000-0000-0000-00000000000c', 'cliente.c@teste.local');

insert into public.clientes (id, nome_empresa, status) values
  ('aaaaaaaa-0000-0000-0000-000000000000', 'Empresa A', 'ativo'),
  ('bbbbbbbb-0000-0000-0000-000000000000', 'Empresa B', 'ativo'),
  ('cccccccc-0000-0000-0000-000000000000', 'Empresa C', 'suspenso');

select public.promover_admin('duda@teste.local', 'Duda');
select public.promover_admin('isa@teste.local', 'Isa');
insert into public.perfis (user_id, papel, cliente_id) values
  ('00000000-0000-0000-0000-00000000000a', 'cliente', 'aaaaaaaa-0000-0000-0000-000000000000'),
  ('00000000-0000-0000-0000-00000000000b', 'cliente', 'bbbbbbbb-0000-0000-0000-000000000000'),
  ('00000000-0000-0000-0000-00000000000c', 'cliente', 'cccccccc-0000-0000-0000-000000000000');

insert into public.atividades (id, cliente_id, titulo, data) values
  ('a1000000-0000-0000-0000-000000000000', 'aaaaaaaa-0000-0000-0000-000000000000', 'Gravação A', '2027-01-10'),
  ('b1000000-0000-0000-0000-000000000000', 'bbbbbbbb-0000-0000-0000-000000000000', 'Gravação B', '2027-01-11'),
  ('c1000000-0000-0000-0000-000000000000', 'cccccccc-0000-0000-0000-000000000000', 'Gravação C', '2027-01-12');
insert into public.conteudos (id, cliente_id, mes, titulo) values
  ('a2000000-0000-0000-0000-000000000000', 'aaaaaaaa-0000-0000-0000-000000000000', '2027-01-01', 'Reels A'),
  ('b2000000-0000-0000-0000-000000000000', 'bbbbbbbb-0000-0000-0000-000000000000', '2027-01-01', 'Reels B');
insert into public.roteiros (id, cliente_id, titulo, texto) values
  ('a3000000-0000-0000-0000-000000000000', 'aaaaaaaa-0000-0000-0000-000000000000', 'Roteiro A', 'texto A'),
  ('b3000000-0000-0000-0000-000000000000', 'bbbbbbbb-0000-0000-0000-000000000000', 'Roteiro B', 'texto B');
insert into public.roteiro_notas_internas (roteiro_id, texto) values
  ('a3000000-0000-0000-0000-000000000000', 'nota interna sobre A');
insert into public.estrategias (cliente_id, tipo, html, publicado) values
  ('aaaaaaaa-0000-0000-0000-000000000000', 'brandbook', '<p>A</p>', true),
  ('bbbbbbbb-0000-0000-0000-000000000000', 'brandbook', '<p>B</p>', false);
insert into public.notificacoes (id, destinatario_id, tipo, titulo) values
  ('a4000000-0000-0000-0000-000000000000', '00000000-0000-0000-0000-00000000000a', 'teste', 'para A'),
  ('b4000000-0000-0000-0000-000000000000', '00000000-0000-0000-0000-00000000000b', 'teste', 'para B');

-- ---------------------------------------------------------------
-- 1. Sem login
-- ---------------------------------------------------------------
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select throws_ok('select * from public.clientes', '42501', null, 'anônimo não lê clientes');
select throws_ok('select * from public.conteudos', '42501', null, 'anônimo não lê conteúdos');
select throws_ok($q$select public.verificar_login('x','1.1.1.1')$q$, '42501', null, 'anônimo não chama verificar_login');
reset role;

-- ---------------------------------------------------------------
-- 2. Cliente A
-- ---------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated","aal":"aal1"}', true);

select is((select count(*) from public.clientes), 1::bigint, 'A vê só o próprio cliente');
select is((select nome_empresa from public.clientes), 'Empresa A', 'A vê a Empresa A');
select is((select count(*) from public.clientes where id = 'bbbbbbbb-0000-0000-0000-000000000000'), 0::bigint, 'A não vê B pedindo o ID de B');
select is((select count(*) from public.atividades), 1::bigint, 'A vê só as próprias atividades');
select is((select count(*) from public.conteudos where cliente_id = 'bbbbbbbb-0000-0000-0000-000000000000'), 0::bigint, 'A não vê conteúdos de B filtrando por cliente_id');
select is((select count(*) from public.roteiros where id = 'b3000000-0000-0000-0000-000000000000'), 0::bigint, 'A não vê roteiro de B pelo ID');
select is((select count(*) from public.roteiro_notas_internas), 0::bigint, 'A não lê notas internas');
select is((select count(*) from public.estrategias), 1::bigint, 'A vê a própria estratégia publicada');
select is((select count(*) from public.perfis), 1::bigint, 'A lê só o próprio perfil');
select is((select count(*) from public.notificacoes where destinatario_id <> auth.uid()), 0::bigint, 'A vê só as próprias notificações');
select is((select count(*) from public.uso_cloudflare), 0::bigint, 'A não lê consumo do Cloudflare');

-- Escrita
select throws_ok($q$insert into public.atividades (cliente_id, titulo, data) values ('aaaaaaaa-0000-0000-0000-000000000000','x','2027-01-01')$q$,
  '42501', null, 'A não cria atividade');
select lives_ok($q$update public.conteudos set status = 'aprovado' where id = 'a2000000-0000-0000-0000-000000000000'$q$,
  'update direto de A não dá erro…');
reset role;
select is((select status::text from public.conteudos where id = 'a2000000-0000-0000-0000-000000000000'), 'pendente',
  '…mas não altera nada (aprovação só por função própria)');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated","aal":"aal1"}', true);
select lives_ok($q$update public.conteudos set titulo = 'hack' where id = 'b2000000-0000-0000-0000-000000000000'$q$, 'update em B não dá erro…');
reset role;
select is((select titulo from public.conteudos where id = 'b2000000-0000-0000-0000-000000000000'), 'Reels B', '…e não altera o conteúdo de B');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated","aal":"aal1"}', true);

-- Escalada de privilégio
select throws_ok($q$update public.perfis set papel = 'admin' where user_id = '00000000-0000-0000-0000-00000000000a'$q$,
  '42501', null, 'A não muda o próprio papel');
select throws_ok($q$insert into public.perfis (user_id, papel) values ('00000000-0000-0000-0000-00000000000a','admin')$q$,
  '42501', null, 'A não cria perfil admin');
select throws_ok($q$select public.promover_admin('cliente.a@teste.local','A')$q$, '42501', null, 'A não chama promover_admin');
select throws_ok($q$select public.registrar_uso_cloudflare(current_date, 1)$q$, '42501', null, 'A não grava consumo');
select throws_ok('select * from public.tentativas_login', '42501', null, 'A não lê tentativas de login');

-- Comentários
select lives_ok($q$insert into public.comentarios (cliente_id, conteudo_id, texto) values ('aaaaaaaa-0000-0000-0000-000000000000','a2000000-0000-0000-0000-000000000000','ok')$q$,
  'A comenta no próprio conteúdo');
select throws_ok($q$insert into public.comentarios (cliente_id, conteudo_id, texto) values ('aaaaaaaa-0000-0000-0000-000000000000','b2000000-0000-0000-0000-000000000000','x')$q$,
  '42501', null, 'A não comenta em conteúdo de B usando o próprio cliente_id');
select throws_ok($q$insert into public.comentarios (cliente_id, conteudo_id, texto) values ('bbbbbbbb-0000-0000-0000-000000000000','b2000000-0000-0000-0000-000000000000','x')$q$,
  '42501', null, 'A não comenta em conteúdo de B usando o cliente_id de B');
select throws_ok($q$insert into public.comentarios (cliente_id, conteudo_id, autor_id, texto) values ('aaaaaaaa-0000-0000-0000-000000000000','a2000000-0000-0000-0000-000000000000','00000000-0000-0000-0000-00000000000b','x')$q$,
  '42501', null, 'A não comenta em nome de outra pessoa');

-- Histórico e notificações
select throws_ok('delete from public.historico', '42501', null, 'A não apaga histórico');
select throws_ok($q$update public.notificacoes set titulo = 'x'$q$, '42501', null, 'A não altera o texto da notificação');
select lives_ok($q$update public.notificacoes set lida_em = now() where id = 'b4000000-0000-0000-0000-000000000000'$q$, 'marcar a de B não dá erro…');
reset role;
select is((select lida_em from public.notificacoes where id = 'b4000000-0000-0000-0000-000000000000'), null, '…e não marca a notificação de B');

-- ---------------------------------------------------------------
-- 3. Cliente B: estratégia não publicada fica invisível
-- ---------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated","aal":"aal1"}', true);
select is((select count(*) from public.estrategias), 0::bigint, 'B não vê estratégia ainda não publicada');
select is((select count(*) from public.comentarios), 0::bigint, 'B não vê o comentário de A');
reset role;

-- ---------------------------------------------------------------
-- 4. Cliente suspenso
-- ---------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000c","role":"authenticated","aal":"aal1"}', true);
select is((select count(*) from public.clientes), 0::bigint, 'suspenso não vê o próprio cliente');
select is((select count(*) from public.atividades), 0::bigint, 'suspenso não vê atividades');
reset role;

-- ---------------------------------------------------------------
-- 5. Admin sem MFA (aal1): sem poder de admin
-- ---------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000d0da","role":"authenticated","aal":"aal1"}', true);
select is((select count(*) from public.clientes), 0::bigint, 'admin sem MFA não vê clientes');
select throws_ok($q$insert into public.clientes (nome_empresa) values ('X')$q$, '42501', null, 'admin sem MFA não cria cliente');
select is((select count(*) from public.perfis), 1::bigint, 'admin sem MFA lê só o próprio perfil (para saber que precisa do MFA)');
reset role;

-- ---------------------------------------------------------------
-- 6. Admin com MFA (aal2)
-- ---------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000d0da","role":"authenticated","aal":"aal2"}', true);
select is((select count(*) from public.clientes), 3::bigint, 'admin com MFA vê todos os clientes');
select is((select count(*) from public.roteiro_notas_internas), 1::bigint, 'admin com MFA lê notas internas');
select lives_ok($q$update public.conteudos set status = 'ajustes' where id = 'a2000000-0000-0000-0000-000000000000'$q$, 'admin altera status do conteúdo');
select throws_ok($q$update public.perfis set papel = 'cliente'$q$, '42501', null, 'nem admin altera perfis pelo navegador');
select throws_ok('delete from public.historico', '42501', null, 'nem admin apaga histórico');
reset role;

select is(
  (select status_anterior || '>' || status_atual from public.historico
    where tabela = 'conteudos' and registro_id = 'a2000000-0000-0000-0000-000000000000' and acao = 'alterado'),
  'pendente>ajustes', 'histórico registra status anterior e atual');
select is(
  (select autor_id from public.historico
    where tabela = 'conteudos' and registro_id = 'a2000000-0000-0000-0000-000000000000' and acao = 'alterado'),
  '00000000-0000-0000-0000-00000000d0da'::uuid, 'histórico registra quem alterou');

-- ---------------------------------------------------------------
-- 7. Espera progressiva de login (chamada pela camada /api como service_role)
-- ---------------------------------------------------------------
set local role service_role;
select public.registrar_login('conta1', '10.0.0.1', false) from generate_series(1, 2);
select is((select row(espera_segundos, exige_turnstile)::text from public.verificar_login('conta1', '10.0.0.1')), '(0,f)', '2 falhas: nada muda');
select public.registrar_login('conta1', '10.0.0.1', false);
select is((select row(espera_segundos, exige_turnstile)::text from public.verificar_login('conta1', '10.0.0.1')), '(0,t)', '3 falhas: Turnstile');
select public.registrar_login('conta1', '10.0.0.1', false) from generate_series(1, 2);
select ok((select espera_segundos between 58 and 60 from public.verificar_login('conta1', '10.0.0.1')), '5 falhas: espera de 1 minuto');
select public.registrar_login('conta1', '10.0.0.1', false) from generate_series(1, 5);
select ok((select espera_segundos between 898 and 900 from public.verificar_login('conta1', '10.0.0.1')), '10 falhas: espera de 15 minutos (teto)');
select is((select row(espera_segundos, exige_turnstile)::text from public.verificar_login('conta1', '10.0.0.2')), '(0,t)',
  'mesma conta de outro IP: sem espera, só Turnstile (atacante não tranca a cliente)');
select public.registrar_login('conta1', '10.0.0.2', true);
select is((select row(espera_segundos, exige_turnstile)::text from public.verificar_login('conta1', '10.0.0.2')), '(0,f)',
  'login certo zera a conta');
reset role;

select * from finish();
rollback;
