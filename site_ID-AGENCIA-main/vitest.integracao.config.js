// Testes de integração: camada /api + Postgres real (RLS das migrações) via tests/suporte/supabase-local.mjs.
// Rodar com: npm run test:integracao  (sobe um Postgres temporário)
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/integracao/**/*.test.js'],
    fileParallelism: false,
    testTimeout: 20000,
    hookTimeout: 30000,
  },
});
