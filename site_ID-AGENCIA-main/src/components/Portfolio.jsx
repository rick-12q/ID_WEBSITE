import { useEffect, useRef } from 'react';
import { contato, linkInstagram, portfolio } from '../content.js';
import { semMovimento } from '../stage.js';
import Depoimentos from './Depoimentos.jsx';
import { Button, externo, Title } from './ui.jsx';

const imagensCases = Object.fromEntries(
  Object.entries(import.meta.glob('../assets/IMAGENS/cases/*.{jpg,jpeg,png,webp}', { eager: true, query: '?url', import: 'default' }))
    .map(([caminho, url]) => [caminho.split('/').pop().replace(/\.[^.]+$/, ''), url])
);
const fotosCases = [
  ['Sala Sob Medida', 'sala-sob-medida'],
  ['Casa Lúmen', 'casa-lumen'],
  ['Colégio Ápice', 'colegio-apice'],
  ['Dra. Nathália Haddad', 'dra-nathalia-haddad'],
];

// O alcance cresce de 2,7 para 30 mil, e a letra cresce junto
function Alcance({ antes, depois }) {
  const ref = useRef(null);
  useEffect(() => {
    if (semMovimento()) return;
    const el = ref.current;
    const num = el.firstChild;
    let raf;
    const t0 = performance.now() + 450;
    const passo = (t) => {
      const p = Math.max(0, Math.min(1, (t - t0) / 1500));
      const e = 1 - (1 - p) ** 4;
      const v = antes + (depois - antes) * e;
      num.textContent = p < 1 ? (v < 10 ? v.toFixed(1).replace('.', ',') : Math.round(v)) : `+${depois}`;
      el.style.transform = `scale(${0.3 + 0.7 * e})`;
      if (p < 1) raf = requestAnimationFrame(passo);
    };
    raf = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(raf);
  }, [antes, depois]);
  return (
    <p className="alcance">
      <span className="so-leitor">Mais de {depois} mil</span>
      <span ref={ref} aria-hidden="true"><b>+{depois}</b> mil</span>
    </p>
  );
}

export default function Portfolio() {
  const { destaque, cases, design } = portfolio;
  const faixa = [...fotosCases, ...fotosCases];
  return (
    <div className="tela cases">
      <div className="cases-fotos" aria-hidden="true">
        <div className="cases-fotos-trilho">
          {faixa.map(([nome, arquivo], i) => (
            <div className="case-foto" key={`${arquivo}-${i}`}>
              {imagensCases[arquivo] ? <img src={imagensCases[arquivo]} alt="" /> : <span>{nome}</span>}
            </div>
          ))}
        </div>
      </div>
      <div className="cases-numero">
        <Title text={portfolio.titulo} className="title-s" />
        <Alcance {...destaque} />
        <p className="entra">{destaque.legenda}</p>
      </div>
      <div className="cases-lista entra">
        <ul>
          {cases.map((c) => (
            <li key={c.cliente}>
              <h2>{c.cliente}</h2>
              <p><strong>{c.segmento}.</strong> {c.texto}</p>
            </li>
          ))}
        </ul>
        <div className="cases-design">
          <h2>{design.titulo}</h2>
          <p>{design.itens.join(', ')}.</p>
          <Button href={linkInstagram} icon="instagram" variant="linha" className="btn-p" {...externo}>
            Ver trabalhos no @{contato.instagram}
          </Button>
        </div>
      </div>
      <Depoimentos />
    </div>
  );
}
