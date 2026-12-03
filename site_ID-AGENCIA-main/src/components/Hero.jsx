import { hero } from '../content.js';
import { Button, Label, Photo, Title } from './ui.jsx';

// Selo circular: texto correndo num círculo, com uma estrela no centro
function Selo({ text }) {
  return (
    <div className="hero-selo" aria-hidden="true">
      <svg className="hero-selo-ring" viewBox="0 0 120 120">
        <defs>
          <path id="selo-circulo" d="M60 60m-44 0a44 44 0 1 1 88 0a44 44 0 1 1-88 0" />
        </defs>
        <text>
          <textPath href="#selo-circulo" textLength="276">
            {text}
          </textPath>
        </text>
      </svg>
      <svg className="hero-selo-star" viewBox="0 0 24 24">
        <path d="M12 2c.6 5.4 4.6 9.4 10 10-5.4.6-9.4 4.6-10 10-.6-5.4-4.6-9.4-10-10 5.4-.6 9.4-4.6 10-10z" />
      </svg>
    </div>
  );
}

export default function Hero() {
  return (
    <section className="hero" id="topo">
      <div className="container hero-grid">
        <div className="hero-copy">
          <Label>{hero.label}</Label>
          <Title as="h1" text={hero.titulo} />
          <p className="hero-sub">{hero.subtitulo}</p>
          <div className="hero-actions">
            <Button href="#contato" arrow>
              {hero.cta}
            </Button>
            <Button variant="ghost" href="#jornada">
              {hero.ctaSecundario}
            </Button>
          </div>
          <p className="hero-sign">
            {hero.assinatura.map((w) => (
              <span key={w}>{w}</span>
            ))}
          </p>
        </div>

        <figure className="hero-visual">
          <div className="hero-arco">
            <span className="hero-arco-verde" aria-hidden="true" />
            <Photo src={hero.foto} alt="Isa e Duda, fundadoras da ID" caption="Foto da Isa e da Duda" className="hero-foto" />
            <span className="hero-bloco" aria-hidden="true" />
            <Selo text={hero.selo} />
          </div>
          <figcaption className="hero-legenda">{hero.legenda}</figcaption>
        </figure>
      </div>
      <div className="dupla hero-faixa" aria-hidden="true">
        <span className="dupla-azul" />
        <span className="dupla-verde" />
      </div>
    </section>
  );
}
