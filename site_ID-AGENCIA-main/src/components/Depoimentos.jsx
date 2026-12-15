import { depoimentos } from '../content.js';

// Só entra na página de Cases quando houver depoimento real cadastrado em content.js
export default function Depoimentos() {
  if (!depoimentos.length) return null;

  return (
    <section className="depoimentos" aria-label="Depoimentos">
      {depoimentos.map((d) => (
        <figure key={d.nome}>
          {d.video && <video src={d.video} controls playsInline preload="metadata" />}
          <blockquote>{d.texto}</blockquote>
          <figcaption>
            {d.nome}
            {d.empresa && `, ${d.empresa}`}
          </figcaption>
        </figure>
      ))}
    </section>
  );
}
