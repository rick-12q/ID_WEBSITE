import { useState } from 'react';
import { portfolio } from '../content.js';
import { Icon, Label, Photo, Reveal, Tag, Title } from './ui.jsx';

export default function Portfolio() {
  const [aba, setAba] = useState(0);
  const { destaque } = portfolio;
  const galeria = portfolio.galerias[aba];

  return (
    <section className="section" id="cases">
      <div className="container">
        <Reveal className="section-head">
          <Label>{portfolio.label}</Label>
          <Title text={portfolio.titulo} />
        </Reveal>

        <Reveal className="destaque">
          <span className="label label-on-dark">{destaque.label}</span>
          <div className="destaque-nums">
            <span className="destaque-antes">{destaque.antes}</span>
            <Icon name="arrow" size={32} />
            <span className="destaque-depois">{destaque.depois}</span>
          </div>
          <p>{destaque.legenda}</p>
        </Reveal>

        <div className="cases">
          {portfolio.cases.map((c, i) => (
            <Reveal as="article" key={c.cliente} className="case card" delay={(i % 2) * 100}>
              <div className="case-head">
                <Tag variant="neutral">{c.segmento}</Tag>
                {c.tempo && <span className="case-tempo">{c.tempo}</span>}
              </div>
              <h3 className="card-title">{c.cliente}</h3>
              <dl className="case-flow">
                {c.desafio && (
                  <div>
                    <dt>Desafio</dt>
                    <dd>{c.desafio}</dd>
                  </div>
                )}
                {c.feito && (
                  <div>
                    <dt>O que fizemos</dt>
                    <dd>{c.feito}</dd>
                  </div>
                )}
                {c.resultado && (
                  <div>
                    <dt>Resultado</dt>
                    <dd>{c.resultado}</dd>
                  </div>
                )}
              </dl>
            </Reveal>
          ))}
        </div>

        <div className="galeria">
          <div className="galeria-tabs" role="tablist" aria-label="Galerias">
            {portfolio.galerias.map((g, i) => (
              <button
                key={g.nome}
                role="tab"
                aria-selected={aba === i}
                className={`galeria-tab ${aba === i ? 'is-active' : ''}`}
                onClick={() => setAba(i)}
              >
                {g.nome}
              </button>
            ))}
          </div>
          <p className="galeria-desc">{galeria.descricao}</p>
          <div className={`galeria-grid galeria-${aba === 0 ? 'video' : 'design'}`} role="tabpanel">
            {galeria.itens.map((item, i) => (
              <Photo key={item} tone={i % 2 ? 'verde' : 'azul'} caption={item} className="galeria-item">
                {aba === 0 && (
                  <span className="galeria-play" aria-hidden="true">
                    <Icon name="play" size={18} />
                  </span>
                )}
              </Photo>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
