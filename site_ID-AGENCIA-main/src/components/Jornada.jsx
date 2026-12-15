import { useEffect, useRef, useState } from 'react';
import { jornada } from '../content.js';
import { cenaEtapa, irPara } from '../stage.js';
import { Icon, Secao, Title } from './ui.jsx';

const { etapas } = jornada;
const fim = etapas.length - 1;

export default function Jornada() {
  const [i, setI] = useState(0);
  const atual = useRef(0);
  const el = useRef(null);
  const etapa = etapas[i];

  const ir = (n) => {
    const alvo = Math.max(0, Math.min(fim, n));
    atual.current = alvo;
    setI(alvo);
  };

  useEffect(() => {
    irPara(cenaEtapa(i, etapas.length), { ms: i ? 1100 : 1300, recuo: i === fim ? 0 : 0.08 });
  }, [i]);

  // Setas do teclado e arrastar com o dedo avançam uma etapa por vez
  useEffect(() => {
    const alvo = el.current;
    let toque = null;

    const tecla = (e) => {
      if (e.altKey || e.metaKey || e.ctrlKey) return;
      if (e.key === 'ArrowRight') ir(atual.current + 1);
      if (e.key === 'ArrowLeft') ir(atual.current - 1);
    };
    const desce = (e) => {
      toque = e.pointerType === 'mouse' ? null : { x: e.clientX, y: e.clientY };
    };
    const sobe = (e) => {
      if (!toque) return;
      const dx = e.clientX - toque.x;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(e.clientY - toque.y) * 1.3) ir(atual.current - Math.sign(dx));
      toque = null;
    };

    window.addEventListener('keydown', tecla);
    alvo.addEventListener('pointerdown', desce);
    alvo.addEventListener('pointerup', sobe);
    return () => {
      window.removeEventListener('keydown', tecla);
      alvo.removeEventListener('pointerdown', desce);
      alvo.removeEventListener('pointerup', sobe);
    };
  }, []);

  return (
    <>
      <div className="tela jornada" ref={el}>
        <div className="jornada-topo">
          <Title text={jornada.titulo} className="title-m" />
          <p className="entra">{jornada.texto}</p>
        </div>

        <div className="etapa" key={i} aria-live="polite">
          <p className="etapa-tempo">
            Etapa {i + 1} de {etapas.length}
            {etapa.tempo && <span>{etapa.tempo}</span>}
          </p>
          <h2 className="title">
            <span className="palavra">
              <span>{etapa.nome}</span>
            </span>
          </h2>
          <p className="etapa-texto">{etapa.texto}</p>
        </div>

        <div className="trilho">
          <button className="seta" onClick={() => ir(i - 1)} disabled={i === 0} aria-label="Etapa anterior">
            <Icon name="anterior" size={24} />
            <span>Anterior</span>
          </button>
          <ol>
            {etapas.map((e, n) => (
              <li key={e.nome} className={n <= i ? 'is-feita' : ''}>
                <button
                  onClick={() => ir(n)}
                  aria-label={`Etapa ${n + 1}: ${e.nome}`}
                  aria-current={n === i ? 'step' : undefined}
                >
                  <span>{n + 1}</span>
                </button>
              </li>
            ))}
          </ol>
          <button className="seta" onClick={() => ir(i + 1)} disabled={i === fim} aria-label="Próxima etapa">
            <span>Próxima etapa</span>
            <Icon name="proximo" size={24} />
          </button>
        </div>
      </div>

      <Secao className="caminho">
        <Title as="h2" text={jornada.resumoTitulo} className="title-m" />
        <ol className="entra">
          {etapas.map((e) => (
            <li key={e.nome}>
              <h3>{e.nome}</h3>
              <p>
                {e.tempo && <strong>{e.tempo}. </strong>}
                {e.texto}
              </p>
            </li>
          ))}
        </ol>
        <p className="corrido entra">{jornada.fechamento}</p>
      </Secao>
    </>
  );
}
