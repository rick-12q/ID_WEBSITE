import { useEffect, useState } from 'react';
import { sobre } from '../content.js';
import { cenas, irPara } from '../stage.js';
import { Foto, Secao, Title } from './ui.jsx';

const base = cenas.sobre;
// Escolher uma sócia aproxima a letra dela e apaga a outra no fundo
const foco = {
  I: { ...base, d: '#E9EDD6', x: 459, y: 690, h: 740, m: { ...base.m, x: 459, h: 1500 } },
  d: { ...base, I: '#E0EAF4', x: 690, y: 660, h: 740, m: { ...base.m, x: 690, y: 660, h: 1500 } },
};

export default function Sobre() {
  const [letra, setLetra] = useState(null);
  const [mexeu, setMexeu] = useState(false);

  useEffect(() => {
    if (mexeu) irPara(letra ? foco[letra] : base, { ms: 900, recuo: 0.04 });
  }, [letra, mexeu]);

  return (
    <>
      <div className="tela sobre">
        <div>
          <Title text={sobre.titulo} />
          <div className="entra">
            {sobre.historia.map((p) => (
              <p key={p} className="corrido">
                {p}
              </p>
            ))}
            <div className="atalhos" role="group" aria-label="Destacar a letra no logo">
              {sobre.socias.map((s) => (
                <button
                  key={s.letra}
                  aria-pressed={letra === s.letra}
                  onClick={() => {
                    setMexeu(true);
                    setLetra(letra === s.letra ? null : s.letra);
                  }}
                >
                  {s.letra} de {s.apelido}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <Secao>
        <Title as="h2" text={sobre.sociasTitulo} className="title-m" />
        <div className="socias entra">
          {sobre.socias.map((s) => (
            <article key={s.letra} className="socia">
              <Foto arquivo={s.arquivo} letra={s.letra} alt={`${s.nome}, sócia da ID`} />
              <div>
                <h3>{s.apelido}</h3>
                <p>
                  <strong>{s.nome}</strong>
                </p>
                <p>{s.bio}</p>
              </div>
            </article>
          ))}
        </div>
      </Secao>

      <Secao className="duas">
        <Title as="h2" text={sobre.crencasTitulo} className="title-m" />
        <ul className="crencas entra">
          {sobre.crencas.map((c) => (
            <li key={c.nome}>
              <h3>{c.nome}</h3>
              <p>{c.texto}</p>
            </li>
          ))}
        </ul>
      </Secao>
    </>
  );
}
