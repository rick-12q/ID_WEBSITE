import { useEffect, useRef, useState } from 'react';
import { sobre } from '../content.js';
import { cenas, irPara } from '../stage.js';
import { fotos, Foto, Secao, Title } from './ui.jsx';
import { Icon } from './ui.jsx';
import { Identidade } from './Logo.jsx';

const base = cenas.sobre;
const foco = {
  I: { ...base, d: '#E6E7E0', x: 459, y: 690, h: 740, m: { ...base.m, I: '#A9B3BB', x: 459, h: 1500 } },
  d: { ...base, I: '#E2E4E3', x: 690, y: 660, h: 740, m: { ...base.m, d: '#B9C0AF', x: 690, y: 660, h: 1500 } },
};

const imagensEquipe = [
  { arquivo: 'dupla', titulo: 'Duda e Isa', legenda: 'Duas ideias, uma identidade.' },
  { arquivo: 'equipe', titulo: 'Nosso time', legenda: 'Gente que faz acontecer.' },
  { arquivo: 'isa', titulo: 'Isa', legenda: 'Criação com intenção.' },
  { arquivo: 'duda', titulo: 'Duda', legenda: 'Estratégia em cada detalhe.' },
];

function CarrosselEquipe() {
  const trilho = useRef(null);
  const [atual, setAtual] = useState(0);
  const disponiveis = imagensEquipe.filter((item) => fotos[item.arquivo]);
  const mover = (direcao) => {
    if (!disponiveis.length) return;
    const proximo = (atual + direcao + disponiveis.length) % disponiveis.length;
    setAtual(proximo);
    trilho.current?.children[proximo]?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'start' });
  };
  if (!disponiveis.length) return null;
  return (
    <div className="sobre-carrossel">
      <div className="sobre-carrossel-topo">
        <div><span className="sobre-kicker">POR TRÁS DA ID</span><h3>Um pouco dos nossos bastidores</h3></div>
        <div className="sobre-controles">
          <button type="button" onClick={() => mover(-1)} aria-label="Foto anterior"><Icon name="anterior" /></button>
          <button type="button" onClick={() => mover(1)} aria-label="Próxima foto"><Icon name="proximo" /></button>
        </div>
      </div>
      <div className="sobre-trilho" ref={trilho} onScroll={(e) => {
        const largura = e.currentTarget.children[0]?.getBoundingClientRect().width || 1;
        setAtual(Math.round(e.currentTarget.scrollLeft / (largura + 18)));
      }}>
        {disponiveis.map((item, i) => (
          <article className={`sobre-slide ${i === atual ? 'is-ativo' : ''}`} key={item.arquivo}>
            <img src={fotos[item.arquivo]} alt={item.titulo} loading="lazy" />
            <div><strong>{item.titulo}</strong><span>{item.legenda}</span></div>
          </article>
        ))}
      </div>
      <div className="sobre-progresso"><span style={{ width: `${((atual + 1) / disponiveis.length) * 100}%` }} /></div>
    </div>
  );
}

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
          <Title
            text={sobre.titulo}
            after={<>{' '}<span className="palavra"><span style={{ '--i': 4 }}>{sobre.tituloFim}</span></span>{' '}<Identidade /></>}
          />
          <div className="entra">
            {sobre.historia.map((p) => <p key={p} className="corrido">{p}</p>)}
            <div className="atalhos" role="group" aria-label="Destacar a letra no logo">
              {sobre.socias.map((s) => (
                <button key={s.letra} aria-pressed={letra === s.letra} onClick={() => { setMexeu(true); setLetra(letra === s.letra ? null : s.letra); }}>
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
              <div><h3>{s.apelido}</h3><p className="socia-nome">{s.nome}</p><p>{s.bio}</p></div>
            </article>
          ))}
        </div>
      </Secao>
      <Secao className="duas">
        <Title as="h2" text={sobre.crencasTitulo} className="title-m" />
        <ul className="crencas entra">
          {sobre.crencas.map((c) => <li key={c.nome}><h3>{c.nome}</h3><p>{c.texto}</p></li>)}
        </ul>
        <CarrosselEquipe />
      </Secao>
    </>
  );
}
