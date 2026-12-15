import { useEffect, useState } from 'react';
import { hero, inicio, linkWhatsApp } from '../content.js';
import { Link } from '../router.jsx';
import { rotas } from '../routes.js';
import { semMovimento } from '../stage.js';
import { monoAll } from './logoPaths.js';
import Segmentos from './Segmentos.jsx';
import { Button, externo, fotos, Icon, Secao, Title } from './ui.jsx';

const slides = Object.entries(
  import.meta.glob('../assets/IMAGENS/hero/*.{jpg,jpeg,png,webp}', { eager: true, query: '?url', import: 'default' })
)
  .sort(([a], [b]) => a.localeCompare(b, 'pt-BR', { numeric: true }))
  .map(([caminho, url]) => ({ url, nome: caminho.split('/').pop().replace(/\.[^.]+$/, '') }));

// Altura da foto que não pode ser cortada, por arquivo
const enquadramento = { '1-isa-e-duda': '48%', '2-duda': '62%', '3-isa': '12%', '4-equipe': '40%' };
const TEMPO = 5500;

function Carrossel() {
  const [atual, setAtual] = useState(0);
  const [anterior, setAnterior] = useState(null);
  const [tocando, setTocando] = useState(() => !semMovimento());
  // As outras fotos só são baixadas depois da primeira
  const [prontas, setProntas] = useState(false);

  const ir = (n) => {
    setProntas(true);
    setAnterior(atual);
    setAtual((n + slides.length) % slides.length);
  };

  useEffect(() => {
    if (!tocando || slides.length < 2) return;
    const t = setTimeout(() => !document.hidden && prontas && ir(atual + 1), TEMPO);
    return () => clearTimeout(t);
  });

  if (!slides.length) return null;
  return (
    <>
      <div className="hero-fotos" aria-hidden="true">
        {slides.map((s, i) => (
          <div key={s.nome} className={`hero-foto ${i === atual ? 'is-atual' : ''} ${i === anterior ? 'is-anterior' : ''}`}>
            {(i === 0 || prontas) && (
              <img
                src={s.url}
                alt=""
                fetchpriority={i === 0 ? 'high' : undefined}
                style={{ objectPosition: `50% ${enquadramento[s.nome] ?? '40%'}` }}
                onLoad={i === 0 ? () => setProntas(true) : undefined}
              />
            )}
          </div>
        ))}
      </div>
      {slides.length > 1 && (
        <div className="hero-controles" role="group" aria-label="Fotos da ID">
          <button onClick={() => ir(atual - 1)} aria-label="Foto anterior">
            <Icon name="anterior" size={22} />
          </button>
          <button onClick={() => setTocando(!tocando)} aria-label={tocando ? 'Pausar fotos' : 'Passar fotos sozinhas'}>
            <Icon name={tocando ? 'pausa' : 'tocar'} size={22} />
          </button>
          <button onClick={() => ir(atual + 1)} aria-label="Próxima foto">
            <Icon name="proximo" size={22} />
          </button>
          <i key={`${atual}-${tocando}`} className={tocando ? 'is-tocando' : ''} style={{ '--tempo': `${TEMPO}ms` }} />
        </div>
      )}
    </>
  );
}

export default function Hero() {
  return (
    <>
      <div className="hero">
        <Carrossel />
        {/* A tarja do brandbook: azul a 82% sobre foto real, texto em off-white */}
        <div className="hero-tarja">
          <svg className="hero-mono" viewBox="359 309 545 752" aria-hidden="true">
            <path fillRule="evenodd" d={monoAll} />
          </svg>
          <Title text={hero.titulo} />
          <div className="hero-pe entra">
            <p>{hero.subtitulo}</p>
            <div className="acoes">
              <Button href={linkWhatsApp()} icon="whatsapp" {...externo}>
                {hero.cta}
              </Button>
              <Button as={Link} to="servicos" variant="linha">
                {hero.ctaSecundario}
              </Button>
            </div>
          </div>
        </div>
      </div>

      <Secao>
        <Segmentos />
      </Secao>

      <Secao className="duas inicio">
        {fotos.dupla && (
          <div className="inicio-foto">
            <img src={fotos.dupla} alt="Duda e Isa conversando sobre peças da ID espalhadas no chão do estúdio" width="1200" height="1409" loading="lazy" />
          </div>
        )}
        <div>
          <Title as="h2" text={inicio.titulo} className="title-m" />
          <p className="corrido entra">{inicio.texto}</p>
          <ul className="guia entra">
            {rotas.slice(2, -1).map((r) => (
              <li key={r.path}>
                <Link to={r.path}>
                  {r.nome}
                  <Icon name="proximo" size={22} />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </Secao>
    </>
  );
}
