import { depoimentos } from '../content.js';
import { Label, Reveal, Title } from './ui.jsx';

// Só entra no site quando houver depoimento real cadastrado em content.js
export default function Depoimentos() {
  if (!depoimentos.length) return null;

  return (
    <section className="section" id="depoimentos">
      <div className="container">
        <Reveal className="section-head">
          <Label>Depoimentos</Label>
          <Title text="Quem já é *ID*" />
        </Reveal>
        <div className="quotes">
          {depoimentos.map((d, i) => (
            <Reveal as="figure" key={d.nome} className="quote" delay={i * 100}>
              {d.video && <video className="quote-video" src={d.video} controls playsInline preload="metadata" />}
              <blockquote>"{d.texto}"</blockquote>
              <figcaption className="label">
                {d.nome}
                {d.empresa && ` · ${d.empresa}`}
              </figcaption>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
