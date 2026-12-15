import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { rotas } from './src/routes.js';

// O GitHub Pages só serve arquivos: gera um index.html por página (com título e descrição próprios) e o 404.
function paginasEstaticas() {
  let outDir = 'dist';
  return {
    name: 'paginas-estaticas',
    apply: 'build',
    configResolved(config) {
      outDir = join(config.root, config.build.outDir);
    },
    closeBundle() {
      const base = readFileSync(join(outDir, 'index.html'), 'utf8');
      const inicio = rotas[0];
      for (const r of rotas.slice(1)) {
        const html = base.replaceAll(inicio.titulo, r.titulo).replaceAll(inicio.descricao, r.descricao);
        mkdirSync(join(outDir, r.path), { recursive: true });
        writeFileSync(join(outDir, r.path, 'index.html'), html);
      }
      writeFileSync(join(outDir, '404.html'), base);
    },
  };
}

export default defineConfig({
  base: '/ID_WEBSITE/',
  plugins: [react(), paginasEstaticas()],
});
