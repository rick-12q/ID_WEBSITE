import { manifesto } from '../content.js';
import { Reveal, Title } from './ui.jsx';

// "A dupla": azul e verde lado a lado, texto sempre em off-white
export default function Manifesto() {
  return (
    <section className="manifesto" aria-label="Manifesto">
      <div className="dupla dupla-band">
        <Reveal className="dupla-azul manifesto-a">
          <Title as="h2" text={manifesto.frase} />
        </Reveal>
        <Reveal className="dupla-verde manifesto-b" delay={120}>
          <p className="manifesto-apoio">{manifesto.apoio}</p>
          <p className="manifesto-txt">{manifesto.quemSomos}</p>
        </Reveal>
      </div>
    </section>
  );
}
