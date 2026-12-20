// Leitura de arquivos no próprio navegador (nada vai para serviços de terceiros) e geração de PDF.
// As bibliotecas só são baixadas quando alguém usa o recurso.

export const ACEITOS_ROTEIRO = '.pdf,.docx,.txt,.md,application/pdf,text/plain,text/markdown,application/vnd.openxmlformats-officedocument.wordprocessingml.document';
export const MAX_ROTEIRO = 10 * 1024 * 1024;

export const extensao = (nome) => String(nome || '').toLowerCase().split('.').pop();

// Texto de um PDF, DOCX, TXT/MD ou HTML. Devolve texto simples, com as quebras de linha preservadas.
export async function lerTexto(arquivo) {
  const ext = extensao(arquivo.name);
  if (ext === 'pdf' || arquivo.type === 'application/pdf') return textoDoPdf(arquivo);
  if (ext === 'docx') {
    const mammoth = await import('mammoth');
    const r = await mammoth.extractRawText({ arrayBuffer: await arquivo.arrayBuffer() });
    return limpar(r.value);
  }
  if (ext === 'html' || ext === 'htm' || arquivo.type === 'text/html') return textoDoHtml(await arquivo.text());
  if (['txt', 'md', 'csv', 'json'].includes(ext) || arquivo.type.startsWith('text/')) return limpar(await arquivo.text());
  throw new Error('Formato não aceito. Use PDF, DOCX, TXT ou MD.');
}

async function textoDoPdf(arquivo) {
  const pdfjs = await import('pdfjs-dist');
  const { default: worker } = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
  pdfjs.GlobalWorkerOptions.workerSrc = worker;
  const doc = await pdfjs.getDocument({ data: new Uint8Array(await arquivo.arrayBuffer()), isEvalSupported: false, disableFontFace: true }).promise;
  const paginas = [];
  for (let p = 1; p <= doc.numPages; p++) {
    const pagina = await doc.getPage(p);
    const { items } = await pagina.getTextContent();
    // Junta os pedaços por linha (mesma altura na página) e só deixa linha em branco
    // onde o PDF tem um espaço maior que o normal entre linhas (troca de parágrafo).
    const linhas = [];
    for (const it of items) {
      if (!('str' in it) || !it.str) continue;
      const y = it.transform?.[5] ?? 0;
      const h = Math.abs(it.transform?.[3] || it.height || 10);
      const ultima = linhas[linhas.length - 1];
      if (ultima && Math.abs(ultima.y - y) <= Math.max(2, h * 0.4)) ultima.texto += it.str;
      else linhas.push({ y, h, texto: it.str });
    }
    let texto = '';
    linhas.forEach((l, k) => {
      if (k) {
        const anterior = linhas[k - 1];
        const salto = anterior.y - l.y;
        texto += salto > Math.max(anterior.h, l.h) * 1.9 ? '\n\n' : '\n';
      }
      texto += l.texto.replace(/\s+$/, '');
    });
    paginas.push(texto);
  }
  await doc.destroy();
  const texto = limpar(paginas.join('\n\n'));
  if (!texto) throw new Error('Este PDF não tem texto selecionável (parece uma imagem escaneada). Cole o texto à mão.');
  return texto;
}

// HTML vira texto sem executar nada: DOMParser cria um documento inerte (scripts não rodam).
// Tabelas viram linhas "rótulo: valor", que é como as métricas são lidas.
export function textoDoHtml(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  doc.querySelectorAll('script, style, noscript, template').forEach((n) => n.remove());
  doc.querySelectorAll('tr').forEach((tr) => {
    const celulas = [...tr.querySelectorAll('th, td')].map((c) => c.textContent.trim()).filter(Boolean);
    tr.replaceWith(doc.createTextNode(`\n${celulas.join(': ')}\n`));
  });
  doc.querySelectorAll('br').forEach((n) => n.replaceWith(doc.createTextNode('\n')));
  doc.querySelectorAll('p, div, li, h1, h2, h3, h4, h5, h6, dt, dd, section, article, header, footer').forEach((n) => n.append(doc.createTextNode('\n')));
  doc.querySelectorAll('dt').forEach((n) => n.append(doc.createTextNode(': ')));
  return limpar(doc.body?.textContent || '');
}

function limpar(t) {
  return String(t || '')
    .replace(/\r\n?/g, '\n')
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
    .replace(/[ \t\u00a0]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function baixar(blob, nome) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nome;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function nomeDeArquivo(t) {
  return (
    String(t || 'roteiro')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^A-Za-z0-9 _-]+/g, '')
      .trim()
      .replace(/\s+/g, '-')
      .slice(0, 80) || 'roteiro'
  );
}

// PDF do roteiro na identidade da ID: título em serifa, metadados discretos, texto com boa leitura.
export async function pdfDoRoteiro({ titulo, objetivo, texto, versao, data_prevista, empresa }) {
  const { jsPDF } = await import('jspdf');
  const pdf = new jsPDF({ unit: 'pt', format: 'a4' });
  const W = pdf.internal.pageSize.getWidth();
  const H = pdf.internal.pageSize.getHeight();
  const M = 64;
  const largura = W - M * 2;
  const AZUL = [24, 51, 75];
  const VERDE = [86, 103, 70];
  const MUDO = [96, 104, 112];
  // As fontes padrão do PDF cobrem português; o que não couber (emoji etc.) vira um espaço.
  const seguro = (s) => String(s || '').replace(/[^\u0000-\u00ff\u2013\u2014\u2018\u2019\u201c\u201d\u2022\u2026\u20ac]/g, ' ');
  let y = M;

  const rodape = () => {
    pdf.setDrawColor(...VERDE);
    pdf.setLineWidth(3);
    pdf.line(0, 0, 0, H);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8.5);
    pdf.setTextColor(...MUDO);
    pdf.text('ID Agência Identidade', M, H - 32);
    pdf.text(`${pdf.getCurrentPageInfo().pageNumber}`, W - M, H - 32, { align: 'right' });
  };
  const espaco = (h) => {
    if (y + h > H - 72) {
      rodape();
      pdf.addPage();
      y = M;
    }
  };

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(9);
  pdf.setTextColor(...VERDE);
  pdf.text(seguro(['ROTEIRO', empresa].filter(Boolean).join('  ·  ').toUpperCase()), M, y);
  y += 26;
  pdf.setFont('times', 'normal');
  pdf.setFontSize(28);
  pdf.setTextColor(...AZUL);
  for (const l of pdf.splitTextToSize(seguro(titulo), largura)) {
    espaco(32);
    pdf.text(l, M, y);
    y += 30;
  }
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(9.5);
  pdf.setTextColor(...MUDO);
  const meta = [`Versão ${versao || 1}`, data_prevista ? `Previsto para ${new Date(`${data_prevista}T12:00:00`).toLocaleDateString('pt-BR')}` : null, `Gerado em ${new Date().toLocaleDateString('pt-BR')}`]
    .filter(Boolean)
    .join('   ·   ');
  pdf.text(meta, M, y);
  y += 16;
  pdf.setDrawColor(220, 222, 218);
  pdf.setLineWidth(0.6);
  pdf.line(M, y, W - M, y);
  y += 26;

  const bloco = (rotulo, corpo, { fonte = 'times', tamanho = 12, entrelinha = 18 } = {}) => {
    espaco(40);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(9);
    pdf.setTextColor(...VERDE);
    pdf.text(rotulo.toUpperCase(), M, y);
    y += 18;
    pdf.setFont(fonte, 'normal');
    pdf.setFontSize(tamanho);
    pdf.setTextColor(20, 30, 40);
    for (const paragrafo of seguro(corpo).split('\n')) {
      const linhas = paragrafo.trim() ? pdf.splitTextToSize(paragrafo, largura) : [''];
      for (const l of linhas) {
        espaco(entrelinha);
        pdf.text(l, M, y);
        y += entrelinha;
      }
    }
    y += 14;
  };
  if (objetivo) bloco('Objetivo', objetivo, { fonte: 'helvetica', tamanho: 10.5, entrelinha: 15 });
  bloco('Roteiro', texto);
  rodape();
  return pdf.output('blob');
}
