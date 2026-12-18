-- =====================================================================
-- Correção: a camada /api (chave secreta = service_role) precisa marcar
-- "senha trocada" no perfil. Projetos novos do Supabase não dão mais
-- privilégios automáticos nas tabelas, então o acesso é concedido aqui,
-- só na coluna necessária. Não altera dados nem políticas.
-- =====================================================================
grant select on public.perfis to service_role;
grant update (precisa_trocar_senha) on public.perfis to service_role;
