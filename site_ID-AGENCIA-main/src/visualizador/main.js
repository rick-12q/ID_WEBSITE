// Visualizador isolado de Brandbook e Diagnóstico ID.
//
// Carregado SEMPRE dentro de <iframe sandbox="allow-scripts"> (sem allow-same-origin):
// origem opaca, sem cookies, sem localStorage do painel, sem acesso ao DOM do painel.
// A CSP desta página (public/_headers) só permite o próprio script, estilos inline,
// fontes do Google e imagens https/data. Nenhum script do HTML colado é executado.
//
// Protocolo com o painel (postMessage), sempre com o "canal" recebido na URL (#canal=…):
//   visualizador → painel: pronto | copiar {texto, pedido} | abrir-link {url}
//   painel → visualizador: renderizar {html} | copiado {ok, pedido}
import DOMPurify from 'dompurify';
import { criarSanitizador, mensagemValida, prepararDocumento } from './preparar.js';

const canal = new URLSearchParams(location.hash.slice(1)).get('canal') || '';
const origemDoPainel = location.origin; // o painel é servido pelo mesmo endereço do visualizador
const sanitizar = criarSanitizador(DOMPurify);
const pendentes = new Map();
let seq = 0;

function enviar(msg) {
  window.parent.postMessage({ canal, ...msg }, origemDoPainel);
}

function estiloBase() {
  const s = document.createElement('style');
  s.dataset.idBase = '';
  s.textContent =
    '#id-aviso-copia{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#18334B;color:#F7F6F2;' +
    'font:600 13px/1.4 system-ui,sans-serif;padding:10px 16px;border-radius:999px;opacity:0;transition:opacity .2s;pointer-events:none;z-index:2147483647}' +
    '#id-aviso-copia.mostrar{opacity:1}[data-id-copiar],[data-id-copiar-de]{cursor:pointer}';
  document.head.appendChild(s);
}

function renderizar(html) {
  for (const el of document.querySelectorAll('[data-id-injetado]')) el.remove();
  for (const nome of [...document.documentElement.attributes].map((a) => a.name)) if (nome !== 'lang') document.documentElement.removeAttribute(nome);
  for (const nome of [...document.body.attributes].map((a) => a.name)) document.body.removeAttribute(nome);

  const { fontes, estilos, corpo, raiz, titulo } = prepararDocumento(html, { DOMParser, sanitizar, retornarFragmento: true });
  for (const href of fontes) {
    const l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = href;
    l.referrerPolicy = 'no-referrer';
    l.dataset.idInjetado = '';
    document.head.appendChild(l);
  }
  for (const css of estilos) {
    const s = document.createElement('style');
    s.textContent = css;
    s.dataset.idInjetado = '';
    document.head.appendChild(s);
  }
  for (const [k, v] of Object.entries(raiz.html)) document.documentElement.setAttribute(k, v);
  for (const [k, v] of Object.entries(raiz.body)) document.body.setAttribute(k, v);
  document.body.replaceChildren(corpo);
  if (titulo) document.title = titulo;
  // Imagens externas sem enviar o endereço do painel.
  for (const img of document.querySelectorAll('img')) img.referrerPolicy = 'no-referrer';
}

function avisar(texto) {
  // Usa o toast do próprio documento (padrão do Brandbook ID), se existir.
  const toast = document.getElementById('toast');
  if (toast) {
    toast.textContent = texto;
    toast.classList.add('show');
    clearTimeout(toast._id);
    toast._id = setTimeout(() => toast.classList.remove('show'), 2000);
    return;
  }
  let a = document.getElementById('id-aviso-copia');
  if (!a) {
    a = document.createElement('div');
    a.id = 'id-aviso-copia';
    a.setAttribute('role', 'status');
    document.body.appendChild(a);
  }
  a.textContent = texto;
  a.classList.add('mostrar');
  clearTimeout(a._id);
  a._id = setTimeout(() => a.classList.remove('mostrar'), 2000);
}

document.addEventListener('click', (e) => {
  const alvo = e.target instanceof Element ? e.target : null;
  if (!alvo) return;
  const copiavel = alvo.closest('[data-id-copiar], [data-id-copiar-de]');
  if (copiavel) {
    e.preventDefault();
    let texto = copiavel.getAttribute('data-id-copiar');
    const de = copiavel.getAttribute('data-id-copiar-de');
    if (de) texto = document.getElementById(de)?.innerText || '';
    if (!texto) return;
    const pedido = ++seq;
    pendentes.set(pedido, { el: copiavel, texto, codigo: Boolean(de) });
    enviar({ tipo: 'copiar', texto: texto.slice(0, 20000), pedido });
    return;
  }
  const link = alvo.closest('a[href]');
  if (link) {
    const href = link.getAttribute('href') || '';
    if (href.startsWith('#')) return; // âncora: rola dentro do documento
    e.preventDefault();
    if (/^(https?:\/\/|mailto:|tel:)/i.test(link.href)) enviar({ tipo: 'abrir-link', url: link.href });
  }
});

window.addEventListener('message', (e) => {
  if (e.source !== window.parent || e.origin !== origemDoPainel) return;
  const m = e.data;
  if (!mensagemValida(m, canal)) return;
  if (m.tipo === 'renderizar') renderizar(m.html);
  if (m.tipo === 'copiado') {
    const p = pendentes.get(m.pedido);
    pendentes.delete(m.pedido);
    if (!p) return;
    if (!m.ok) return avisar('Não foi possível copiar');
    if (p.codigo) {
      const antes = p.el.textContent;
      p.el.textContent = 'Copiado ✓';
      setTimeout(() => (p.el.textContent = antes), 2000);
    } else {
      avisar(`${p.texto.slice(0, 60)} copiado ✓`);
    }
  }
});

estiloBase();
if (canal && window.parent !== window) enviar({ tipo: 'pronto' });
