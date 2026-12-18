// Prepara o HTML de Brandbook/Diagnóstico (gerado por IA) para exibição segura.
//
// Roda DENTRO do visualizador isolado (iframe sandbox, origem opaca, CSP própria).
// 1. Lê o HTML de forma inerte (DOMParser não executa nada).
// 2. Converte os botões de copiar conhecidos (onclick="copyHex(this)" / copyCode('id', this))
//    em atributos de dados; o visualizador trata esses cliques com o próprio código.
// 3. Remove scripts, handlers on*, iframes, formulários, objetos e URLs perigosas (DOMPurify).
// 4. Devolve estilos, fontes permitidas e o corpo já limpo.
// Funções puras: recebem DOMParser e DOMPurify para poderem ser testadas fora do navegador.

export const LIMITE_COPIA = 20000;
const FONTES_PERMITIDAS = /^https:\/\/fonts\.googleapis\.com\/css2?\?[^"'<>\s]{1,2000}$/;
const COPY_HEX = /^\s*copyHex\(\s*this\s*\)\s*;?\s*$/;
const COPY_CODE = /^\s*copyCode\(\s*['"]([A-Za-z][\w:.-]{0,99})['"]\s*,\s*this\s*\)\s*;?\s*$/;
const ATRIBUTOS_RAIZ = ['class', 'style', 'lang', 'dir', 'data-theme'];

export function converterBotoesDeCopiar(doc) {
  for (const el of doc.querySelectorAll('[onclick]')) {
    const codigo = el.getAttribute('onclick') || '';
    let m;
    if (COPY_HEX.test(codigo)) {
      const valor = (el.getAttribute('data-hex') || el.textContent || '').trim().slice(0, 200);
      if (valor) el.setAttribute('data-id-copiar', valor);
    } else if ((m = COPY_CODE.exec(codigo))) {
      el.setAttribute('data-id-copiar-de', m[1]);
    }
    el.removeAttribute('onclick');
  }
  // Convenção para HTML novo: data-copiar="texto" funciona sem script nenhum.
  for (const el of doc.querySelectorAll('[data-copiar]')) {
    el.setAttribute('data-id-copiar', (el.getAttribute('data-copiar') || '').slice(0, 2000));
  }
}

export function criarSanitizador(DOMPurify) {
  const purificador = DOMPurify;
  purificador.addHook('uponSanitizeAttribute', (no, dados) => {
    const nome = dados.attrName;
    // <use> do SVG só pode apontar para símbolos do próprio documento.
    if (no.nodeName.toLowerCase() === 'use' && (nome === 'href' || nome === 'xlink:href')) {
      if (!/^#[\w:.-]{1,100}$/.test(dados.attrValue)) dados.keepAttr = false;
    }
    if (nome === 'href' && no.nodeName.toLowerCase() === 'a') {
      if (!/^(https?:|mailto:|tel:|#)/i.test(dados.attrValue.trim())) dados.keepAttr = false;
    }
    if (nome === 'style') dados.attrValue = limparCss(dados.attrValue);
    if (nome === 'src' && !/^(https:|data:image\/(png|jpe?g|gif|webp|avif);)/i.test(dados.attrValue.trim())) dados.keepAttr = false;
  });
  return (html, opcoes = {}) =>
    purificador.sanitize(html, {
      ADD_TAGS: ['use'],
      ADD_ATTR: ['data-id-copiar', 'data-id-copiar-de', 'target'],
      FORBID_TAGS: ['style', 'link', 'meta', 'base', 'form', 'iframe', 'frame', 'object', 'embed', 'script', 'noscript', 'template', 'portal'],
      FORBID_ATTR: ['srcset', 'formaction', 'ping'],
      ALLOW_DATA_ATTR: true,
      ...opcoes,
    });
}

// Devolve { fontes, estilos, corpo, raiz: {html:{}, body:{}} }
export function prepararDocumento(html, { DOMParser, sanitizar, retornarFragmento = false }) {
  const doc = new DOMParser().parseFromString(String(html), 'text/html');
  converterBotoesDeCopiar(doc);

  const fontes = [];
  for (const link of doc.querySelectorAll('link[rel~="stylesheet"][href]')) {
    const href = link.getAttribute('href').trim();
    if (FONTES_PERMITIDAS.test(href) && fontes.length < 5) fontes.push(href);
  }
  const estilos = [...doc.querySelectorAll('style')].map((s) => limparCss(s.textContent || '')).filter(Boolean);

  const raiz = { html: {}, body: {} };
  for (const [alvo, el] of [['html', doc.documentElement], ['body', doc.body]]) {
    for (const nome of ATRIBUTOS_RAIZ) {
      const valor = el?.getAttribute(nome);
      if (valor) raiz[alvo][nome] = nome === 'style' ? limparCss(valor) : valor.slice(0, 500);
    }
  }
  const corpo = sanitizar(doc.body ? doc.body.innerHTML : '', retornarFragmento ? { RETURN_DOM_FRAGMENT: true } : {});
  return { fontes, estilos, corpo, raiz, titulo: (doc.title || '').slice(0, 200) };
}

// CSS: tira @import de fora das fontes permitidas, expressões antigas e url(javascript:).
export function limparCss(css) {
  return String(css)
    .replace(/@import\s+(?:url\(\s*)?['"]?([^'")\s;]*)[^;]*;?/gi, (todo, url) => (/^https:\/\/fonts\.googleapis\.com\//.test(url) ? todo : ''))
    .replace(/expression\s*\(/gi, '(')
    .replace(/url\(\s*['"]?\s*javascript:[^)]*\)/gi, 'none')
    .replace(/-moz-binding\s*:[^;]+;?/gi, '')
    .slice(0, 600000);
}

// Valida as mensagens trocadas com o painel (mesmo formato nos dois lados).
export function mensagemValida(dados, canal) {
  if (!dados || typeof dados !== 'object' || dados.canal !== canal || typeof dados.tipo !== 'string') return false;
  switch (dados.tipo) {
    case 'pronto':
      return true;
    case 'renderizar':
      return typeof dados.html === 'string' && dados.html.length <= 1100000;
    case 'copiar':
      return typeof dados.texto === 'string' && dados.texto.length > 0 && dados.texto.length <= LIMITE_COPIA && typeof dados.pedido === 'number';
    case 'copiado':
      return typeof dados.ok === 'boolean' && typeof dados.pedido === 'number';
    case 'abrir-link':
      return typeof dados.url === 'string' && dados.url.length <= 2000 && /^(https?:\/\/|mailto:|tel:)/i.test(dados.url);
    default:
      return false;
  }
}
