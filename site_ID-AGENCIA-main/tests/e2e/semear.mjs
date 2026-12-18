// Dados de teste para o e2e (só no Postgres temporário). Nenhum dado real.
export async function semear(sb) {
  const cli = await sb.sql(
    `insert into public.clientes (nome_empresa, contato_nome, contato_email, cor_primaria, cor_secundaria, instagram)
     values ('Clínica Aurora', 'Paula', 'paula@aurora.test', '#2F5D62', '#DFEEEA', 'clinica.aurora'),
            ('Café Bruma', 'Bruno', 'bruno@bruma.test', '#6B4226', '#F3E9DC', null)
     returning id`
  );
  const [a, b] = cli.rows.map((r) => r.id);
  await sb.criarUsuario({ email: 'duda@id.test', senha: 'Senha-da-Duda-2026', papel: 'admin', nome: 'Duda', comFator: true });
  await sb.criarUsuario({ email: 'isa@id.test', senha: 'Senha-da-Isa-2026', papel: 'admin', nome: 'Isa' });
  await sb.criarUsuario({ email: 'paula@aurora.test', senha: 'Senha-Aurora-2026', papel: 'cliente', nome: 'Paula', clienteId: a });
  await sb.criarUsuario({ email: 'bruno@bruma.test', senha: 'Senha-Bruma-2026', papel: 'cliente', nome: 'Bruno', clienteId: b });
  if (globalThis.semearFases) await globalThis.semearFases(sb, { a, b });
}
