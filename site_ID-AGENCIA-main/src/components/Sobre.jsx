import { useEffect, useState } from 'react';
import { sobre } from '../content.js';
import { cenas, irPara } from '../stage.js';
import { Title } from './ui.jsx';

const base = cenas.sobre;
// Escolher uma sócia aproxima a letra dela e apaga a outra no fundo
const foco = {
  I: { ...base, d: '#E9EDD6', x: 459, y: 640, h: 620, ax: 0.5, ay: 0.45, m: { x: 459, y: 640, h: 1250, ax: 0.5, ay: 0.3 } },
  d: { ...base, I: '#E0EAF4', x: 700, y: 620, h: 620, ax: 0.5, ay: 0.45, m: { x: 690, y: 620, h: 1250, ax: 0.5, ay: 0.3 } },
};

export default function Sobre() {
  const [letra, setLetra] = useState(null);
  const [mexeu, setMexeu] = useState(false);

  useEffect(() => {
    if (mexeu) irPara(letra ? foco[letra] : base, { ms: 900, recuo: 0.04 });
  }, [letra, mexeu]);

  return (
    <div className="sobre">
      <Title text={sobre.titulo} className="title-m" />

      <div className="socias">
        {sobre.socias.map((s) => {
          const ativa = letra === s.letra;
          return (
            <article key={s.letra} className={`socia socia-${s.letra} ${ativa ? 'is-ativa' : ''} ${letra && !ativa ? 'is-apagada' : ''}`}>
              {s.foto && <img src={import.meta.env.BASE_URL + s.foto} alt={s.nome} loading="lazy" />}
              <h2>
                <button
                  aria-pressed={ativa}
                  onClick={() => {
                    setMexeu(true);
                    setLetra(ativa ? null : s.letra);
                  }}
                >
                  {s.apelido}
                </button>
              </h2>
              <p className="socia-nome">{s.nome}</p>
              <p>{s.bio}</p>
            </article>
          );
        })}
      </div>

      <ul className="crencas entra">
        {sobre.crencas.map((c) => (
          <li key={c}>{c}</li>
        ))}
      </ul>
    </div>
  );
}
