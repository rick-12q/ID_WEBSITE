import { publico } from '../content.js';
import { Label, Reveal, Rich, Title } from './ui.jsx';

// §2 Público-alvo + o diferencial da ID (§1)
export default function Publico() {
  return (
    <section className="section publico" id="para-quem">
      <div className="container publico-grid">
        <Reveal className="publico-main">
          <Label>{publico.label}</Label>
          <Title text={publico.titulo} />
          <p className="publico-texto">{publico.texto}</p>
          <ul className="publico-segmentos">
            {publico.segmentos.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
          <p className="publico-fecho">{publico.fecho}</p>
        </Reveal>

        <Reveal className="publico-diferencial" delay={120}>
          <Label>{publico.diferencialLabel}</Label>
          <p>{publico.diferencial}</p>
          <p className="publico-tempo">
            <Rich text={publico.tempo} />
          </p>
        </Reveal>
      </div>
    </section>
  );
}
