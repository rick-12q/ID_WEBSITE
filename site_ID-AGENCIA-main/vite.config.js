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

// GitHub Pages serve o site em /ID_WEBSITE/ (padrão, nada muda no deploy atual).
// No Cloudflare Pages o build roda com VITE_BASE=/ e o mesmo código serve site + painel.
const base = process.env.VITE_BASE || '/ID_WEBSITE/';
// O painel só existe onde há a camada /api (Cloudflare). No GitHub Pages o build continua só com o site.
const comPainel = base === '/';

export default defineConfig({
  base,
  plugins: [react(), paginasEstaticas()],
  build: {
    // Cloudflare: duas entradas independentes (o site não carrega nada do painel).
    // GitHub Pages: configuração original, saída idêntica à de antes.
    rollupOptions: comPainel ? { input: { site: 'index.html', painel: 'painel/index.html', visualizador: 'visualizador/index.html' } } : {},
  },
  server: {
    // Em desenvolvimento, /api vai para o `wrangler pages dev` (porta 8788).
    proxy: { '/api': 'http://localhost:8788' },
  },
  test: {
    include: ['tests/unit/**/*.test.js'],
  },
});
