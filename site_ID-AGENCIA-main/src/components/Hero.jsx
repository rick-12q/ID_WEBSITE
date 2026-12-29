import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { hero, inicio, inicioCases, inicioJornada, inicioServicos, linkWhatsApp, portfolio, servicos } from '../content.js';
import { Link } from '../router.jsx';
import { rotas } from '../routes.js';
import { semMovimento } from '../stage.js';
import { monoAll } from './logoPaths.js';
import { Wordmark } from './Logo.jsx';
import { Button, externo, fotos, Icon, Secao, Title } from './ui.jsx';

// Fotos editáveis em /Fotos. A ordem do carrossel é definida pelo nome do arquivo.
const lista = (imagens) =>
  Object.entries(imagens)
    .sort(([a], [b]) => a.localeCompare(b, 'pt-BR', { numeric: true }))
    .map(([caminho, url]) => ({ url, nome: caminho.split('/').pop().replace(/\.[^.]+$/, '') }));
const fotosLargas = lista(import.meta.glob('../../Fotos/01-Inicio/desktop/*.{jpg,jpeg,png,webp}', { eager: true, query: '?url', import: 'default' }));
const fotosEmPe = lista(import.meta.glob('../../Fotos/01-Inicio/celular/*.{jpg,jpeg,png,webp}', { eager: true, query: '?url', import: 'default' }));

const celular = window.matchMedia('(max-width: 699px)');
const useCelular = () =>
  useSyncExternalStore(
    (fn) => {
      celular.addEventListener('change', fn);
      return () => celular.removeEventListener('change', fn);
    },
    () => celular.matches
  );

// Ajuste vertical do enquadramento das fotos largas da Home.
const enquadramento = { '1-isa-e-duda': '48%', '2-duda': '62%', '3-isa': '12%', '4-equipe': '40%' };
const TEMPO = 5500;

function Carrossel({ slides, emPe }) {
  const [atual, setAtual] = useState(0);
  const [anterior, setAnterior] = useState(null);
  const [tocando, setTocando] = useState(() => !semMovimento());
  const toque = useRef(null);
  const [prontas, setProntas] = useState(false);

  const ir = (n) => {
    setProntas(true);
    setAnterior(atual);
    setAtual((n + slides.length) % slides.length);
  };

  useEffect(() => {
    if (!tocando || slides.length < 2) return;
    const t = setTimeout(() => !document.hidden && prontas && ir(atual + 1), TEMPO);
    return () => clearTimeout(t);
  });

  if (!slides.length) return null;
  return (
    <>
      <div className="hero-fotos" aria-hidden="true"
        onPointerDown={(e) => (toque.current = e.clientX)}
        onPointerUp={(e) => {
          const dx = e.clientX - (toque.current ?? e.clientX);
          if (Math.abs(dx) > 40) ir(atual - Math.sign(dx));
        }}>
        {slides.map((s, i) => (
          <div key={s.nome} className={`hero-foto ${i === atual ? 'is-atual' : ''} ${i === anterior ? 'is-anterior' : ''}`}>
            {(i === 0 || prontas) && <img src={s.url} alt="" fetchpriority={i === 0 ? 'high' : undefined}
              style={{ objectPosition: emPe ? '50% 0' : `50% ${enquadramento[s.nome] ?? '40%'}` }}
              onLoad={i === 0 ? () => setProntas(true) : undefined} />}
          </div>
        ))}
      </div>
      {slides.length > 1 && (
        <div className="hero-controles" role="group" aria-label="Fotos da ID">
          <button onClick={() => ir(atual - 1)} aria-label="Foto anterior"><Icon name="anterior" size={22} /></button>
          <button onClick={() => setTocando(!tocando)} aria-label={tocando ? 'Pausar fotos' : 'Passar fotos sozinhas'}><Icon name={tocando ? 'pausa' : 'tocar'} size={22} /></button>
          <button onClick={() => ir(atual + 1)} aria-label="Próxima foto"><Icon name="proximo" size={22} /></button>
          <div className="hero-progresso" aria-hidden="true" style={{ '--tempo': `${TEMPO}ms` }}>
            {slides.map((s, i) => <span key={s.nome} className={i < atual ? 'is-visto' : i === atual ? 'is-atual' : ''}>
              <i key={`${atual}-${tocando}`} className={i === atual && tocando ? 'is-tocando' : ''} />
            </span>)}
          </div>
        </div>
      )}
    </>
  );
}

function Nomes() {
  return (
    <svg className="nomes" viewBox="0 0 1200 1409" aria-hidden="true">
      <g className="nome nome-duda">
        <text x="232" y="150" textAnchor="middle">Duda</text>
        <path pathLength="1" d="M252 182C262 252 306 296 378 304" />
        <path className="ponta" d="M347 277L381 304L343 323" />
      </g>
      <g className="nome nome-isa">
        <text x="1010" y="160" textAnchor="middle">Isa</text>
        <path pathLength="1" d="M994 192C986 258 946 304 872 318" />
        <path className="ponta" d="M902 288L869 318L908 334" />
      </g>
    </svg>
  );
}

export default function Hero() {
  const noCelular = useCelular();
  const emPe = noCelular && fotosEmPe.length > 0;
  return (
    <>
      <div className="hero">
        <div className="hero-logo"><Wordmark width={186} /></div>
        <Carrossel key={emPe ? 'em-pe' : 'largo'} slides={emPe ? fotosEmPe : fotosLargas} emPe={emPe} />
        <div className="hero-tarja">
          <svg className="hero-mono" viewBox="359 309 545 752" aria-hidden="true"><path fillRule="evenodd" d={monoAll} /></svg>
          <Title text={hero.titulo} />
          <div className="hero-pe entra">
            <p>{hero.subtitulo}</p>
            <div className="acoes">
              <Button href={linkWhatsApp()} icon="whatsapp" {...externo}>{hero.cta}</Button>
              <Button as={Link} to="servicos" variant="linha" className="hero-segundo">{hero.ctaSecundario}</Button>
            </div>
          </div>
        </div>
      </div>
      <Secao className="resumo resumo-servicos" aria-labelledby="resumo-servicos">
        <div className="resumo-cabeca">
          <Title as="h2" id="resumo-servicos" text={inicioServicos.titulo} className="title-m" />
          <p>{inicioServicos.texto}</p>
        </div>
        <ul className="resumo-servicos-grade entra">
          {servicos.lista.filter((s) => s.visivel !== false).map((s, i) => (
            <li key={s.nome} style={{ '--i': i }}>
              <Link to="servicos">
                <span className="resumo-num">{String(i + 1).padStart(2, '0')}</span>
                <strong>{s.nome}</strong>
                <small>{s.texto}</small>
              </Link>
            </li>
          ))}
        </ul>
        <div className="resumo-acao entra"><Button as={Link} to="servicos" variant="linha">{inicioServicos.botao}</Button></div>
      </Secao>
      <Secao className="resumo resumo-jornada" aria-labelledby="resumo-jornada">
        <div className="resumo-cabeca">
          <Title as="h2" id="resumo-jornada" text={inicioJornada.titulo} className="title-m" />
          <p>{inicioJornada.texto}</p>
        </div>
        <ol className="encadeamento entra">
          {inicioJornada.passos.map((p, i) => (
            <li key={p.nome} style={{ '--i': i }}>
              <span className="elo-marca" aria-hidden="true">{i + 1}</span>
              <h3>{p.nome}</h3>
              <p>{p.texto}</p>
              {i < inicioJornada.passos.length - 1 && (
                <span className="elo-seta" aria-hidden="true" />
              )}
            </li>
          ))}
        </ol>
        <div className="resumo-acao entra"><Button as={Link} to="jornada" variant="linha">{inicioJornada.botao}</Button></div>
      </Secao>
      <Secao className="resumo resumo-cases" aria-labelledby="resumo-cases">
        <div className="resumo-cases-numero">
          <Title as="h2" id="resumo-cases" text={inicioCases.titulo} className="title-m" />
          <p className="resumo-cases-alcance entra"><b>+{portfolio.destaque.depois} mil</b><span>{portfolio.destaque.legenda}</span></p>
        </div>
        <div className="entra">
          <ul className="resumo-cases-lista">
            {portfolio.cases.map((c) => <li key={c.cliente}><strong>{c.cliente}</strong><span>{c.segmento}</span></li>)}
          </ul>
          <Button as={Link} to="cases" variant="linha">{inicioCases.botao}</Button>
        </div>
      </Secao>
      <Secao className="duas inicio">
        {fotos.dupla && <div className="inicio-foto">
          <img src={fotos.dupla} alt="Duda e Isa conversando sobre peças da ID espalhadas no chão do estúdio" width="1200" height="1409" loading="lazy" />
          <Nomes />
        </div>}
        <div>
          <Title as="h2" text={inicio.titulo} className="title-m" />
          <p className="corrido entra">{inicio.texto}</p>
          <ul className="guia entra">{rotas.slice(2, -1).map((r) => (
            <li key={r.path}><Link to={r.path}>{r.nome}<Icon name="proximo" size={22} /></Link></li>
          ))}</ul>
        </div>
      </Secao>
    </>
  );
}
