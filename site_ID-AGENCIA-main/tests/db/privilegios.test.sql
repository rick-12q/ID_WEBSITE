-- Garantias globais depois de todas as migrações (pgTAP).
begin;
select plan(5);
select is((select count(*)::int from pg_tables t join pg_class c on c.relname = t.tablename and c.relnamespace = 'public'::regnamespace
           where t.schemaname = 'public' and not c.relrowsecurity), 0, 'RLS ligada em todas as tabelas de public');
select is((select count(*)::int from information_schema.role_table_grants where table_schema = 'public' and grantee = 'anon'
           and table_name not in (select c.relname from pg_depend d join pg_class c on c.oid = d.objid where d.deptype = 'e' and d.classid = 'pg_class'::regclass)), 0,
          'anon não tem privilégio em nenhuma tabela');
select is((select count(*)::int from pg_proc p where p.pronamespace = 'public'::regnamespace and p.prorettype <> 'trigger'::regtype
           and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e') and has_function_privilege('anon', p.oid, 'execute')), 0,
          'anon não executa nenhuma função de public (funções de gatilho não são chamáveis diretamente)');
select is((select count(*)::int from pg_proc p where p.pronamespace = 'public'::regnamespace and p.prosecdef
           and not exists (select 1 from unnest(p.proconfig) c where c like 'search_path=%')), 0,
          'toda função SECURITY DEFINER fixa o search_path');
select is((select count(*)::int from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname like 'logos_%'), 4,
          'bucket logos tem as 4 políticas');
select * from finish();
rollback;
