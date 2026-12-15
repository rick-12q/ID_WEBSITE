import { useEffect, useState } from 'react';
import { linkWhatsApp, servicos } from '../content.js';
import { cenas, irPara, ponta } from '../stage.js';
import { Button, externo, Title } from './ui.jsx';

const lista = servicos.lista.filter((s) => s.visivel !== false);

export default function Servicos() {
  const [aberto, setAberto] = useState(0);
  const [mexeu, setMexeu] = useState(false);

  // Cada serviço é outro ponto do traço
  useEffect(() => {
    if (!mexeu) return;
    const { x, y } = ponta(aberto < 0 ? 0.5 : (aberto + 0.5) / lista.length);
    irPara({ ...cenas.servicos, x, y }, { ms: 900, recuo: 0.05 });
  }, [aberto, mexeu]);

  return (
    <div className="servicos">
      <div className="servicos-copy">
        <Title text={servicos.titulo} className="title-m" />
        <p className="entra">{servicos.nota}</p>
      </div>

      <ul className="lista entra">
        {lista.map((s, i) => {
          const ativo = aberto === i;
          return (
            <li key={s.nome} className={ativo ? 'is-aberto' : ''}>
              <h2>
                <button
                  id={`servico-${i}`}
                  aria-expanded={ativo}
                  aria-controls={`painel-${i}`}
                  onClick={() => {
                    setMexeu(true);
                    setAberto(ativo ? -1 : i);
                  }}
                >
                  <span>{s.nome}</span>
                  <i className="sinal" aria-hidden="true" />
                </button>
              </h2>
              <div id={`painel-${i}`} role="region" aria-labelledby={`servico-${i}`} className="painel" inert={ativo ? undefined : ''}>
                <div>
                  <p>{s.texto}</p>
                  <Button
                    href={linkWhatsApp(`Oi, ID! Vim pelo site e quero saber mais sobre ${s.nome}.`)}
                    icon="whatsapp"
                    className="btn-p"
                    {...externo}
                  >
                    Quero saber mais
                  </Button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
