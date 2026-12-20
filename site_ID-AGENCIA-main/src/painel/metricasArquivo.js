// Lê os números do Instagram de um arquivo TXT/HTML/JSON gerado por uma IA a partir de prints.
// Nada é salvo direto: os números preenchem o formulário e a equipe confere antes de salvar.

export const PROMPT_METRICAS = `Você vai ler prints do painel profissional do Instagram (Insights) e devolver os números do mês.

REGRAS
- Use SOMENTE números que aparecem nos prints. Não estime, não calcule médias, não invente.
- Se um indicador não aparecer em nenhum print, escreva "não informado".
- Copie o número exatamente como está, por extenso (ex.: 12.480, não 12,4 mil). Se o print só mostrar abreviado (12,4 mil), copie como está.
- Responda APENAS com o bloco abaixo, em texto puro, sem comentários antes ou depois.

FORMATO (uma linha por indicador)
MÊS: AAAA-MM
SEGUIDORES: 
ALCANCE: 
IMPRESSÕES: 
VISUALIZAÇÕES: 
INTERAÇÕES: 
CURTIDAS: 
COMENTÁRIOS: 
COMPARTILHAMENTOS: 
SALVAMENTOS: 

Mês de referência: [MÊS E ANO]
Prints anexados: [ANEXE OS PRINTS]`;

// Sinônimos em português e inglês, do mais específico ao mais genérico.
const SINONIMOS = {
  seguidores: ['seguidores', 'followers', 'total de seguidores'],
  alcance: ['contas alcancadas', 'contas alcançadas', 'alcance', 'reach', 'accounts reached'],
  impressoes: ['impressoes', 'impressões', 'impressions'],
  visualizacoes: ['visualizacoes', 'visualizações', 'views', 'reproducoes', 'reproduções', 'plays'],
  interacoes: ['interacoes', 'interações', 'interactions', 'engajamento total', 'total de interacoes', 'total de interações', 'content interactions'],
  curtidas: ['curtidas', 'likes', 'curtir'],
  comentarios: ['comentarios', 'comentários', 'comments'],
  compartilhamentos: ['compartilhamentos', 'shares', 'compartilhados', 'envios'],
  salvamentos: ['salvamentos', 'salvos', 'saves', 'salvamento'],
};

const MESES = ['janeiro', 'fevereiro', 'marco', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const sem = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

// "12.480" → 12480 · "12,4 mil" → 12400 · "1,2 mi" → 1200000 · "3.4K" → 3400 · "não informado" → null
export function numeroDoInstagram(bruto) {
  if (bruto === null || bruto === undefined) return null;
  if (typeof bruto === 'number') return Number.isFinite(bruto) && bruto >= 0 ? Math.round(bruto) : null;
  const t = sem(String(bruto)).replace(/\s+/g, ' ').trim();
  const m = t.match(/(\d[\d.,\s]*)\s*(mil|mi|milhao|milhoes|milhão|milhões|bi|k|m|b)?\b/);
  if (!m || /nao informado|n\/a|^-+$/.test(t.slice(0, 20))) return null;
  let num = m[1].replace(/\s/g, '');
  const sufixo = m[2];
  const mult = !sufixo ? 1 : ['mil', 'k'].includes(sufixo) ? 1e3 : ['bi', 'b'].includes(sufixo) ? 1e9 : 1e6;
  if (sufixo) {
    num = num.replace(/\./g, num.includes(',') ? '' : '.').replace(',', '.');
    const v = Number(num);
    return Number.isFinite(v) ? Math.round(v * mult) : null;
  }
  // Sem sufixo: pontos e vírgulas são separadores de milhar (o Instagram não mostra decimais em contagens).
  const partes = num.split(/[.,]/);
  if (partes.length > 1 && partes.slice(1).every((p) => p.length === 3)) num = partes.join('');
  else if (partes.length > 1) num = partes[0]; // "4,5" sem sufixo não é contagem: fica só a parte inteira
  const v = Number(num);
  return Number.isFinite(v) ? v : null;
}

function mesDoTexto(t) {
  const iso = t.match(/(20\d{2})[-/](0[1-9]|1[0-2])(?!\d)/);
  if (iso) return `${iso[1]}-${iso[2]}`;
  const br = t.match(/(?<!\d)(0?[1-9]|1[0-2])[/-](20\d{2})/);
  if (br) return `${br[2]}-${br[1].padStart(2, '0')}`;
  const s = sem(t);
  for (let i = 0; i < 12; i++) {
    const m = s.match(new RegExp(`${MESES[i]}\\s*(?:de|/)?\\s*(20\\d{2})`));
    if (m) return `${m[1]}-${String(i + 1).padStart(2, '0')}`;
  }
  return null;
}

// Devolve { mes, valores: { indicador: número }, encontrados: [ids] }.
export function lerMetricas(texto) {
  const valores = {};
  let mes = null;
  const bruto = String(texto || '').trim();

  // 1) JSON (objeto, ou lista com um objeto por mês: usa o último)
  if (/^[[{]/.test(bruto)) {
    try {
      let j = JSON.parse(bruto);
      if (Array.isArray(j)) j = j[j.length - 1];
      if (j && typeof j === 'object') {
        for (const [k, v] of Object.entries(j)) {
          const chave = sem(k).replace(/[^a-z ]/g, ' ').trim();
          if (/^mes|month/.test(chave)) mes = mesDoTexto(String(v)) || mes;
          const id = indicadorDe(chave);
          if (id && valores[id] === undefined) valores[id] = numeroDoInstagram(v);
        }
        return resultado(mes, valores);
      }
    } catch {
      // não era JSON: segue como texto
    }
  }

  // 2) Linhas "RÓTULO: valor" (ou "rótulo — valor", "rótulo  valor")
  for (const linha of bruto.split(/\n+/)) {
    const l = linha.replace(/^[\s*•\-–|#>]+/, '').replace(/\*\*/g, '').trim();
    if (!l) continue;
    const m = l.match(/^(.{2,60}?)\s*(?::|=|—|–|-|\|)\s*(.+)$/) || l.match(/^([^\d]{2,60}?)\s+(\d[\d.,\s]*(?:mil|mi|k|m)?\b.*)$/i);
    if (!m) continue;
    const rotulo = sem(m[1]).replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim();
    if (/^(mes|month|periodo|referencia)/.test(rotulo)) {
      mes = mesDoTexto(m[2]) || mes;
      continue;
    }
    const id = indicadorDe(rotulo);
    if (id && valores[id] === undefined) {
      const n = numeroDoInstagram(m[2]);
      if (n !== null || /nao informado/.test(sem(m[2]))) valores[id] = n;
    }
  }
  return resultado(mes || mesDoTexto(bruto.slice(0, 400)), valores);
}

function indicadorDe(rotulo) {
  for (const [id, nomes] of Object.entries(SINONIMOS)) {
    if (nomes.some((n) => rotulo === sem(n) || rotulo.startsWith(`${sem(n)} `) || rotulo.endsWith(` ${sem(n)}`))) return id;
  }
  return null;
}

function resultado(mes, valores) {
  const limpos = Object.fromEntries(Object.entries(valores).filter(([, v]) => Number.isInteger(v) && v >= 0 && v <= 2_000_000_000));
  return { mes, valores: limpos, encontrados: Object.keys(limpos) };
}
