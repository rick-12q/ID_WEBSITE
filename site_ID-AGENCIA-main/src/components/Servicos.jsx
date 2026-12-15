import { useEffect, useState } from 'react';
import { linkWhatsApp, servicos } from '../content.js';
import { cenas, irPara, ponta, semMovimento } from '../stage.js';
import { Button, externo, Secao, Title } from './ui.jsx';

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

  // O atalho abre o serviço certo e leva até ele
  const abrir = (nome) => {
    const i = lista.findIndex((s) => s.nome === nome);
    setMexeu(true);
    setAberto(i);
    const botao = document.getElementById(`servico-${i}`);
    botao.focus({ preventScroll: true });
    setTimeout(() => {
      const r = botao.getBoundingClientRect();
      if (r.top < 100 || r.bottom > window.innerHeight - 220) {
        window.scrollTo({ top: window.scrollY + r.top - 120, behavior: semMovimento() ? 'auto' : 'smooth' });
      }
    }, 520);
  };

  return (
    <>
      <div className="tela servicos">
        <div className="servicos-copy">
          <Title text={servicos.titulo} className="title-m" />
          <div className="entra">
            <p className="corrido">{servicos.texto}</p>
            <div className="atalhos">
              {servicos.atalhos
                .filter((a) => lista.some((s) => s.nome === a.servico))
                .map((a) => (
                  <button
                    key={a.frase}
                    aria-pressed={lista[aberto]?.nome === a.servico}
                    onClick={() => abrir(a.servico)}
                  >
                    {a.frase}
                  </button>
                ))}
            </div>
          </div>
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
                <div
                  id={`painel-${i}`}
                  role="region"
                  aria-labelledby={`servico-${i}`}
                  className="painel"
                  inert={ativo ? undefined : ''}
                >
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

      <Secao className="duas">
        <Title as="h2" text={servicos.notaTitulo} className="title-m" />
        <p className="corrido entra">{servicos.nota}</p>
      </Secao>
    </>
  );
}
