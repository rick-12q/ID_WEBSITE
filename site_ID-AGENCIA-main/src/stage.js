// O palco: o logo da ID em escala de arquitetura, atrás de todas as páginas.
// Cada página é um enquadramento do I (Isa) e do d (Duda). Navegar é mover a câmera pelo traço.
// Coordenadas no sistema do brandbook: o monograma ocupa x 359–904 e y 309–1061.
import { monoD, monoI } from './components/logoPaths.js';
import { traco } from './traco.js';

// Cores do brandbook v1.0. Os tons suaves são azul e verde com transparência sobre o off-white, nunca uma cor nova.
const AZUL = '#18334B';
const NOITE = '#0F2131';
const VERDE = '#566746';
const FLORESTA = '#2B3524';
const PAPEL = '#F7F6F2';
const sobre = (cor, fundo, alfa) =>
  '#' + [1, 3, 5].map((i) => Math.round(parseInt(cor.slice(i, i + 2), 16) * alfa + parseInt(fundo.slice(i, i + 2), 16) * (1 - alfa)).toString(16).padStart(2, '0')).join('');
const suaves = { I: sobre(AZUL, PAPEL, 0.1), d: sobre(VERDE, PAPEL, 0.16) };
const claro = { bg: PAPEL, ...suaves, ink: NOITE, destaque: VERDE };
const escuro = { ink: PAPEL, destaque: PAPEL };

// x, y: ponto do logo em foco · h: quanto do logo cabe na altura da tela · ax, ay: onde o foco cai na tela
// m: enquadramento para tela em pé. A cor do texto (ink) passa de 4,5:1 sobre fundo, I e d.
export const cenas = {
  '': { ...claro, x: 640, y: 660, h: 800, ax: 0.5, ay: 0.5, m: { x: 630, y: 690, h: 1500, ax: 0.5, ay: 0.5 } },
  'para-quem': { ...escuro, bg: VERDE, I: sobre(FLORESTA, VERDE, 0.3), d: sobre(FLORESTA, VERDE, 0.16), x: 480, y: 900, h: 420, ax: 0.6, ay: 0.5, m: { x: 470, y: 900, h: 720, ax: 0.6, ay: 0.4 } },
  servicos: { ...claro, x: 700, y: 560, h: 520, ax: 0.2, ay: 0.5, m: { x: 700, y: 560, h: 900, ax: 0.5, ay: 0.4 } },
  jornada: { ...escuro, bg: NOITE, I: AZUL, d: VERDE, x: 630, y: 690, h: 400, ax: 0.66, ay: 0.4, m: { x: 630, y: 690, h: 700, ax: 0.5, ay: 0.34 } },
  cases: { ...claro, x: 800, y: 420, h: 360, ax: 0.34, ay: 0.52, m: { x: 800, y: 420, h: 640, ax: 0.5, ay: 0.3 } },
  portfolio: { ...claro, x: 520, y: 780, h: 620, ax: 0.82, ay: 0.46, m: { x: 520, y: 780, h: 1100, ax: 0.5, ay: 0.28 } },
  sobre: { ...claro, I: AZUL, d: VERDE, x: 630, y: 690, h: 960, ax: 0.78, ay: 0.52, m: { ...suaves, x: 630, y: 690, h: 1500, ax: 0.5, ay: 0.34 } },
  contato: { ...escuro, bg: AZUL, I: sobre(NOITE, AZUL, 0.45), d: sobre(VERDE, AZUL, 0.5), x: 735, y: 945, h: 420, ax: 0.42, ay: 0.3, m: { x: 720, y: 960, h: 620, ax: 0.7, ay: 0.16 } },
};

const CORES = ['bg', 'I', 'd'];
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const suave = (t) => (t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2);
const mix = (a, b, t) => a + (b - a) * t;
export const semMovimento = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Ponto do traço (0 a 1) onde a caneta está
const TRECHOS = traco.length / 3 - 1;
export function ponta(t) {
  const p = Math.max(0, Math.min(1, t)) * TRECHOS;
  const i = Math.min(TRECHOS - 1, Math.floor(p)) * 3;
  const f = p - i / 3;
  return { x: mix(traco[i], traco[i + 3], f), y: mix(traco[i + 1], traco[i + 4], f), r: mix(traco[i + 2], traco[i + 5], f) };
}

// Desenha o d como a mão escreve: traço de espessura variável, até o ponto t
function escrever(c, t) {
  const fim = ponta(t);
  let [x, y] = traco;
  c.lineCap = 'round';
  for (let i = 1; i <= Math.ceil(t * TRECHOS); i++) {
    const ultimo = i >= t * TRECHOS;
    const [nx, ny, r] = ultimo ? [fim.x, fim.y, fim.r] : [traco[i * 3], traco[i * 3 + 1], traco[i * 3 + 2]];
    c.beginPath();
    c.lineWidth = r * 2;
    c.moveTo(x, y);
    c.lineTo(nx, ny);
    c.stroke();
    x = nx;
    y = ny;
  }
}

// Jornada ID: cada etapa escreve mais um trecho do "d". Só na última a identidade aparece inteira.
export function cenaEtapa(i, total) {
  const base = cenas.jornada;
  if (i === total - 1) return { ...base, x: 630, y: 685, h: 1000, ax: 0.74, ay: 0.47, escrita: 1, m: { x: 630, y: 685, h: 1650, ax: 0.5, ay: 0.31 } };
  const t = 0.16 + (i / (total - 1)) * 0.8;
  const { x, y } = ponta(t);
  return { ...base, x, y, escrita: t, m: { x, y, h: 760, ax: 0.6, ay: 0.32 } };
}

let canvas, ctx, pI, pD;
let cena = null; // destino, como descrito em `cenas`
let agora = null; // valores em tela
let voo = null;
let raf = 0;
let w = 0;
let h = 0;
let dpr = 1;
// Ao rolar, as letras sobem um pouco e se aproximam da cor do fundo: a leitura passa para a frente
let rolagem = 0;
const mouse = { x: 0, y: 0, tx: 0, ty: 0 };

const resolver = (c) => {
  const q = h > w ? { ...c, ...c.m } : c;
  return { x: q.x, y: q.y, s: h / q.h, ax: q.ax, ay: q.ay, escrita: c.escrita ?? 1, queda: 0, bg: rgb(q.bg), I: rgb(q.I), d: rgb(q.d) };
};

function desenhar() {
  const { x, y, s, ax, ay, escrita, queda } = agora;
  const cor = (k) => `rgb(${agora[k].map((v, i) => Math.round(mix(v, agora.bg[i], rolagem * 0.72))).join(',')})`;
  const k = s * dpr;
  const tx = (ax * w + mouse.x * 14) * dpr - x * k;
  const ty = (ay * h + mouse.y * 14 - (semMovimento() ? 0 : rolagem * h * 0.1)) * dpr - y * k;

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = cor('bg');
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const parcial = escrita < 0.999;

  // No logo, as letras têm recortes onde se cruzam. Em movimento, a base do I é completada por baixo do d
  // (a serifa de cima, espelhada) e o d passa inteiro por trás da haste.
  const quedaPx = queda * h * dpr * 1.4;
  if (parcial || queda > 0) {
    ctx.save();
    ctx.setTransform(k, 0, 0, -k, tx, ty + 1422.4 * k - quedaPx);
    ctx.beginPath();
    ctx.rect(370, 388, 180, 260);
    ctx.clip();
    ctx.fillStyle = cor('I');
    ctx.fill(pI, 'evenodd');
    ctx.restore();
  }

  ctx.setTransform(k, 0, 0, k, tx, ty);
  if (!parcial) {
    ctx.fillStyle = cor('d');
    ctx.fill(pD, 'evenodd');
  } else if (escrita > 0.001) {
    ctx.strokeStyle = cor('d');
    escrever(ctx, escrita);
  }

  ctx.setTransform(k, 0, 0, k, tx, ty - quedaPx);
  ctx.fillStyle = cor('I');
  ctx.fill(pI, 'evenodd');
}

function quadro(t) {
  raf = 0;
  let segue = false;

  if (voo) {
    voo.t0 ??= t;
    const bruto = Math.min(1, (t - voo.t0) / voo.ms);
    const e = suave(bruto);
    const { de, para } = voo;
    for (const k of ['x', 'y', 'ax', 'ay', 'escrita', 'queda']) agora[k] = mix(de[k], para[k], e);
    // A câmera recua no meio do voo e volta a se aproximar
    agora.s = Math.exp(mix(Math.log(de.s), Math.log(para.s), e)) * (1 - voo.recuo * Math.sin(Math.PI * e));
    // A cor chega antes da câmera, para o texto novo já entrar legível
    const eCor = suave(Math.min(1, bruto * 1.7));
    for (const k of CORES) agora[k] = de[k].map((v, i) => mix(v, para[k][i], eCor));
    if (bruto < 1) segue = true;
    else voo = null;
  }

  mouse.x += (mouse.tx - mouse.x) * 0.07;
  mouse.y += (mouse.ty - mouse.y) * 0.07;
  if (Math.abs(mouse.tx - mouse.x) + Math.abs(mouse.ty - mouse.y) > 0.004) segue = true;

  desenhar();
  if (segue) pedir();
}
const pedir = () => {
  raf ||= requestAnimationFrame(quadro);
};

function medir() {
  // No celular a barra do navegador some ao rolar e dispara resize sem mudar o palco
  if (w === window.innerWidth && h === canvas.clientHeight && canvas.width === Math.round(w * dpr)) return;
  w = window.innerWidth;
  h = canvas.clientHeight;
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  if (cena) {
    voo = null;
    agora = resolver(cena);
    desenhar();
  }
}

export function montar(el) {
  canvas = el;
  ctx = el.getContext('2d', { alpha: false });
  pI ??= new Path2D(monoI);
  pD ??= new Path2D(monoD);
  medir();

  const mover = (e) => {
    if (e.pointerType !== 'mouse' || semMovimento()) return;
    mouse.tx = 0.5 - e.clientX / w;
    mouse.ty = 0.5 - e.clientY / h;
    pedir();
  };
  const rolar = () => {
    const nova = Math.min(1, window.scrollY / (h * 0.65));
    if (nova === rolagem) return;
    rolagem = nova;
    pedir();
  };
  window.addEventListener('scroll', rolar, { passive: true });
  window.addEventListener('resize', medir);
  window.addEventListener('pointermove', mover, { passive: true });
  return () => {
    cancelAnimationFrame(raf);
    raf = 0;
    window.removeEventListener('scroll', rolar);
    window.removeEventListener('resize', medir);
    window.removeEventListener('pointermove', mover);
  };
}

export function irPara(nova, { ms = 1300, recuo = 0.22 } = {}) {
  cena = nova;
  if (!canvas) return;
  const para = resolver(nova);
  const abertura = !agora;
  if (semMovimento()) {
    agora = para;
    voo = null;
    pedir();
    return;
  }
  // Primeira visita: o I desce e o d se escreve em volta dele
  if (abertura) agora = { ...para, s: para.s * 1.12, escrita: 0, queda: 1 };
  voo = { de: { ...agora }, para, ms: abertura ? 1900 : ms, recuo: abertura ? 0 : recuo };
  pedir();
}
