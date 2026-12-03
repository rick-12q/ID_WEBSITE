import { sobre } from '../content.js';
import { Monogram } from './Logo.jsx';
import { Label, Photo, Reveal, Title } from './ui.jsx';

export default function Sobre() {
  return (
    <section className="section section-soft" id="sobre">
      <div className="container">
        <div className="sobre-intro">
          <Reveal className="sobre-copy">
            <Label>{sobre.label}</Label>
            <Title text={sobre.titulo} />
            {sobre.historia.map((p) => (
              <p key={p.slice(0, 20)} className="sobre-p">
                {p}
              </p>
            ))}
          </Reveal>

          <Reveal className="sobre-logo" delay={120}>
            <Monogram height={220} title="ID: o I azul da Isa e o d verde da Duda" />
            <div className="sobre-legenda">
              <span className="sobre-legenda-i">I · Isa</span>
              <span className="sobre-legenda-d">d · Duda</span>
            </div>
          </Reveal>
        </div>

        <div className="socias">
          {sobre.socias.map((s, i) => (
            <Reveal as="article" key={s.apelido} className={`socia socia-${s.cor}`} delay={i * 120}>
              <Photo src={s.foto} alt={s.nome} tone={s.cor} caption={`Foto · ${s.apelido}`} className="socia-foto" />
              <div className="socia-body">
                <h3 className="socia-nome">
                  <em>{s.apelido}</em>
                </h3>
                <span className="label">{s.nome}</span>
                <p>{s.bio}</p>
              </div>
            </Reveal>
          ))}
        </div>

        <div className="crencas">
          <Reveal>
            <Title as="h3" text={sobre.crencasTitulo} />
          </Reveal>
          <ol className="crencas-list">
            {sobre.crencas.map((c, i) => (
              <Reveal as="li" key={c.nome} delay={i * 60}>
                <span className="crenca-num">{String(i + 1).padStart(2, '0')}</span>
                <strong>{c.nome}</strong>
                <span>{c.texto}</span>
              </Reveal>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
