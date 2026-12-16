import { useEffect, useRef, useState } from 'react';
import { jornada } from '../content.js';
import { cenaEtapa, irPara } from '../stage.js';
import { Icon, Title } from './ui.jsx';

const { etapas } = jornada;
const fim = etapas.length - 1;

// Tempo de leitura de cada etapa: a entrada do texto mais o ritmo de quem lê com calma
const leitura = ({ nome, tempo = '', texto }) => 2400 + `${nome} ${tempo} ${texto}`.trim().split(/\s+/).length * 300;

const botaoPassagem = {
  parada: { icone: 'tocar', texto: 'Passagem automática' },
  tocando: { icone: 'pausa', texto: 'Pausar' },
  pausada: { icone: 'tocar', texto: 'Continuar' },
};

export default function Jornada() {
  const [i, setI] = useState(0);
  const [passagem, setPassagem] = useState('parada');
  const atual = useRef(0);
  const barra = useRef(null);
  const corrida = useRef(null);
  const el = useRef(null);
  const etapa = etapas[i];

  const ir = (n) => {
    const alvo = Math.max(0, Math.min(fim, n));
    if (alvo === atual.current) return;
    atual.current = alvo;
    setI(alvo);
    // Trocar de etapa à mão com a passagem pausada encerra a passagem; tocando, ela segue da nova etapa
    setPassagem((p) => (p === 'pausada' ? 'parada' : p));
  };

  const alternar = () => {
    if (passagem === 'parada' && i === fim) ir(0);
    setPassagem(passagem === 'tocando' ? 'pausada' : 'tocando');
  };

  // A barra é o próprio relógio: quando termina de correr, passa a etapa
  const ligada = passagem !== 'parada';
  useEffect(() => {
    if (!ligada) return;
    const a = barra.current.animate([{ width: '0%' }, { width: '100%' }], { duration: leitura(etapas[i]), fill: 'forwards' });
    a.onfinish = () => (i === fim ? setPassagem('parada') : ir(i + 1));
    corrida.current = a;
    return () => {
      a.onfinish = null;
      a.cancel();
    };
  }, [i, ligada]);

  useEffect(() => {
    if (passagem === 'pausada') corrida.current.pause();
    if (passagem === 'tocando' && corrida.current.playState === 'paused') corrida.current.play();
  }, [passagem]);

  useEffect(() => {
    irPara(cenaEtapa(i, etapas.length), { ms: i ? 1100 : 1300, recuo: i === fim ? 0 : 0.08 });
  }, [i]);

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
          <span className="palavra"><span>{etapa.nome}</span></span>
        </h2>
        <p className="etapa-texto">{etapa.texto}</p>
      </div>
      <div className={`trilho ${ligada ? 'is-auto' : ''}`}>
        <button className="seta" onClick={() => ir(i - 1)} disabled={i === 0} aria-label="Etapa anterior">
          <Icon name="anterior" size={24} /><span>Anterior</span>
        </button>
        <ol>
          {etapas.map((e, n) => (
            <li key={e.nome} className={`${n <= i ? 'is-feita' : ''} ${ligada && n === i ? 'is-correndo' : ''}`}>
              <button onClick={() => ir(n)} aria-label={`Etapa ${n + 1}: ${e.nome}`} aria-current={n === i ? 'step' : undefined}>
                <span>{n + 1}</span>
              </button>
              {ligada && n === i && <i className="corrida" ref={barra} />}
            </li>
          ))}
        </ol>
        <button className="seta seta-proxima" onClick={() => ir(i + 1)} disabled={i === fim} aria-label="Próxima etapa">
          <span>Próxima etapa</span><Icon name="proximo" size={24} />
        </button>
        <button className="passagem" onClick={alternar}>
          <Icon name={botaoPassagem[passagem].icone} size={18} />
          <span>{botaoPassagem[passagem].texto}</span>
        </button>
      </div>
    </div>
  );
}
