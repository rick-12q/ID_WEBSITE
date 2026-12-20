// @vitest-environment jsdom
// Leitura de métricas de arquivos gerados por IA (TXT, HTML, JSON).
import { describe, it, expect } from 'vitest';
import { lerMetricas, numeroDoInstagram } from '../../src/painel/metricasArquivo.js';
import { textoDoHtml } from '../../src/painel/arquivos.js';
describe('metricas', () => {
  it('numeros', () => {
    expect(numeroDoInstagram('12.480')).toBe(12480);
    expect(numeroDoInstagram('12,4 mil')).toBe(12400);
    expect(numeroDoInstagram('1,2 mi')).toBe(1200000);
    expect(numeroDoInstagram('3.4K')).toBe(3400);
    expect(numeroDoInstagram('1.234.567')).toBe(1234567);
    expect(numeroDoInstagram('não informado')).toBe(null);
    expect(numeroDoInstagram('845')).toBe(845);
  });
  it('bloco', () => {
    const r = lerMetricas(`MÊS: 2026-11\nSEGUIDORES: 12.480\nALCANCE: 48,3 mil\nIMPRESSÕES: não informado\n**Curtidas**: 2.104\n- Comentários — 87\nSalvos 312\nCompartilhamentos: 1,1 mil`);
    expect(r).toEqual({ mes: '2026-11', valores: { seguidores: 12480, alcance: 48300, curtidas: 2104, comentarios: 87, salvamentos: 312, compartilhamentos: 1100 }, encontrados: expect.any(Array) });
  });
  it('html', () => {
    const t = textoDoHtml('<h1>Métricas de novembro de 2026</h1><table><tr><th>Indicador</th><th>Valor</th></tr><tr><td>Contas alcançadas</td><td>48.312</td></tr><tr><td>Seguidores</td><td>12.480</td></tr></table><script>alert(1)</script>');
    const r = lerMetricas(t);
    expect(r.mes).toBe('2026-11');
    expect(r.valores).toEqual({ alcance: 48312, seguidores: 12480 });
  });
  it('json', () => {
    expect(lerMetricas('{"mes":"2026-10","seguidores":"9.100","interacoes":540}').valores).toEqual({ seguidores: 9100, interacoes: 540 });
  });
});
