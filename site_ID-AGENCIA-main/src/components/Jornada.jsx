import { jornada } from '../content.js';
import { Label, Reveal, Title } from './ui.jsx';

export default function Jornada() {
  const n = jornada.camadas.length;

  return (
    <section className="section section-dark" id="jornada">
      <div className="container">
        <Reveal className="section-head">
          <Label>{jornada.label}</Label>
          <Title text={jornada.titulo} />
          <p className="section-intro">{jornada.abertura}</p>
        </Reveal>

        <ol className="steps">
          {jornada.etapas.map((e, i) => (
            <Reveal as="li" key={e.nome} className="step" delay={(i % 4) * 80}>
              <span className="step-num">{String(i + 1).padStart(2, '0')}</span>
              {e.tempo && <span className="step-time">{e.tempo}</span>}
              <h3 className="step-name">{e.nome}</h3>
              <p>{e.texto}</p>
            </Reveal>
          ))}
        </ol>

        <Reveal className="camadas">
          <div className="camadas-rings" aria-hidden="true">
            {jornada.camadas
              .slice()
              .reverse()
              .map((c, i) => {
                const size = 100 - i * (68 / (n - 1));
                return (
                  <span key={c} className="ring" style={{ width: `${size}%`, height: `${size}%` }}>
                    <span className="ring-label">{c}</span>
                  </span>
                );
              })}
          </div>
          <div className="camadas-copy">
            <p className="camadas-list">{jornada.camadas.join(', ')}.</p>
            <Title as="h3" text={jornada.fechamento} />
          </div>
        </Reveal>
      </div>
    </section>
  );
}
