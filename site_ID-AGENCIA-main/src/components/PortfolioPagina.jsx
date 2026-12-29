import { useEffect, useRef, useState } from 'react';
import { contato, linkInstagram, portfolioPagina as p } from '../content.js';
import { semMovimento } from '../stage.js';
import { Button, externo, Icon, Secao, Title } from './ui.jsx';

// Mídias em Fotos/05-Portfolio, uma pasta por bloco. A ordem segue o nome do arquivo (1, 2, 3…).
const ler = (imagens) =>
  Object.entries(imagens)
    .sort(([a], [b]) => a.localeCompare(b, 'pt-BR', { numeric: true }))
    .map(([caminho, url]) => ({ url, nome: caminho.split('/').pop().replace(/\.[^.]+$/, '') }));
const porNome = (lista) => Object.fromEntries(lista.map((x) => [x.nome, x.url]));
const perfis = ler(import.meta.glob('../../Fotos/05-Portfolio/perfis/*.{webp,jpg,jpeg,png}', { eager: true, query: '?url', import: 'default' }));
const logos = porNome(ler(import.meta.glob('../../Fotos/05-Portfolio/logos/*.{webp,svg,png}', { eager: true, query: '?url', import: 'default' })));
const design = ler(import.meta.glob('../../Fotos/05-Portfolio/design/*.{webp,jpg,jpeg,png}', { eager: true, query: '?url', import: 'default' }));
const carrosseis = ler(import.meta.glob('../../Fotos/05-Portfolio/carrosseis/*.{webp,jpg,jpeg,png}', { eager: true, query: '?url', import: 'default' }));
const videos = ler(import.meta.glob('../../Fotos/05-Portfolio/videos/*.{mp4,webm}', { eager: true, query: '?url', import: 'default' }));
const capasVideos = porNome(ler(import.meta.glob('../../Fotos/05-Portfolio/videos/*.{jpg,webp}', { eager: true, query: '?url', import: 'default' })));
const stories = ler(import.meta.glob('../../Fotos/05-Portfolio/stories/*.{mp4,webm}', { eager: true, query: '?url', import: 'default' }));
const capasStories = porNome(ler(import.meta.glob('../../Fotos/05-Portfolio/stories/*.{jpg,webp}', { eager: true, query: '?url', import: 'default' })));
const resultados = ler(import.meta.glob('../../Fotos/05-Portfolio/resultados/*.{webp,jpg,jpeg,png}', { eager: true, query: '?url', import: 'default' }));
const aneis = resultados.filter((r) => r.nome.startsWith('visualizacoes'));
const reels = resultados.filter((r) => r.nome.startsWith('reels'));
const ALT_ANEIS = ['115.270 visualizações', '37.726 visualizações'];
const ALT_REELS = ['Reels com 476 mil visualizações', 'Reels com 201 mil visualizações', 'Reels com 173 mil visualizações'];

// Só um vídeo toca por vez na página.
let tocando = null;

// Vídeo vertical: carrega e toca ao passar o mouse (computador) ou ao tocar (celular). O botão liga o som.
function Video({ url, capa, rotulo }) {
  const ref = useRef(null);
  const [estado, setEstado] = useState('parado'); // parado | carregando | tocando
  const [som, setSom] = useState(false);

  const tocar = () => {
    const el = ref.current;
    if (!el) return;
    if (tocando && tocando !== el) tocando.pause();
    tocando = el;
    if (el.readyState < 3) setEstado('carregando');
    el.play().catch(() => setEstado('parado'));
  };
  const pausar = () => ref.current?.pause();
  const mouse = (e) => e.pointerType === 'mouse';

  return (
    <figure
      className={`pf-video is-${estado}`}
      onPointerEnter={(e) => mouse(e) && tocar()}
      onPointerLeave={(e) => mouse(e) && pausar()}
    >
      <video
        ref={ref}
        src={url}
        poster={capa}
        muted={!som}
        loop
        playsInline
        preload="none"
        aria-label={rotulo}
        onPlaying={() => setEstado('tocando')}
        onWaiting={() => setEstado('carregando')}
        onPause={() => setEstado('parado')}
      />
      <button
        type="button"
        className="pf-play"
        aria-label={estado === 'tocando' ? `Pausar: ${rotulo}` : `Tocar: ${rotulo}`}
        onClick={() => (ref.current?.paused ? tocar() : pausar())}
      >
        <span className="pf-play-icone"><Icon name={estado === 'tocando' ? 'pausa' : 'tocar'} size={22} /></span>
      </button>
      <button
        type="button"
        className="pf-som"
        aria-pressed={som}
        aria-label={som ? 'Desligar o som' : 'Ligar o som'}
        onClick={() => {
          setSom((v) => !v);
          tocar();
        }}
      >
        <Icon name={som ? 'som' : 'mudo'} size={18} />
      </button>
    </figure>
  );
}

// Trilho horizontal: rola com o dedo, arrastando com o mouse ou pelas setas.
function Trilho({ className, children }) {
  const ref = useRef(null);
  const [pontas, setPontas] = useState({ inicio: true, fim: false });
  const arrasto = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const medir = () => setPontas({ inicio: el.scrollLeft < 8, fim: el.scrollLeft + el.clientWidth >= el.scrollWidth - 8 });
    medir();
    el.addEventListener('scroll', medir, { passive: true });
    window.addEventListener('resize', medir);
    return () => {
      el.removeEventListener('scroll', medir);
      window.removeEventListener('resize', medir);
    };
  }, []);

  const passo = (dir) => {
    const el = ref.current;
    el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: semMovimento() ? 'auto' : 'smooth' });
  };

  return (
    <div className="pf-trilho">
      <div
        ref={ref}
        className={className}
        onPointerDown={(e) => {
          if (e.pointerType !== 'mouse' || e.button !== 0) return;
          arrasto.current = { x: e.clientX, inicio: ref.current.scrollLeft, moveu: false };
        }}
        onPointerMove={(e) => {
          const a = arrasto.current;
          if (!a) return;
          const dx = e.clientX - a.x;
          if (!a.moveu && Math.abs(dx) > 6) {
            a.moveu = true;
            ref.current.classList.add('is-arrastando');
          }
          if (a.moveu) ref.current.scrollLeft = a.inicio - dx;
        }}
        onPointerUp={() => {
          ref.current.classList.remove('is-arrastando');
          setTimeout(() => (arrasto.current = null), 0);
        }}
        onPointerLeave={() => {
          ref.current.classList.remove('is-arrastando');
          arrasto.current = null;
        }}
        onClickCapture={(e) => {
          if (arrasto.current?.moveu) {
            e.preventDefault();
            e.stopPropagation();
          }
        }}
      >
        {children}
      </div>
      <div className="pf-setas">
        <button type="button" onClick={() => passo(-1)} disabled={pontas.inicio} aria-label="Vídeos anteriores"><Icon name="anterior" size={20} /></button>
        <button type="button" onClick={() => passo(1)} disabled={pontas.fim} aria-label="Próximos vídeos"><Icon name="proximo" size={20} /></button>
      </div>
    </div>
  );
}

function Cabeca({ titulo, texto, kicker }) {
  return (
    <div className="pf-cabeca">
      <div>
        {kicker && <span className="pf-kicker">{kicker}</span>}
        <Title as="h2" text={titulo} className="title-m" />
      </div>
      {texto && <p>{texto}</p>}
    </div>
  );
}

const arroba = (u) => (
  <a key={u} href={`https://instagram.com/${u}`} {...externo}>@{u}</a>
);

export default function PortfolioPagina() {
  return (
    <>
      <div className="tela pf-abertura">
        <div>
          <span className="pf-kicker entra">@{contato.instagram}</span>
          <Title text={p.titulo} />
          <p className="corrido entra">{p.sobre}</p>
        </div>
      </div>

      <Secao className="pf-secao">
        <Cabeca titulo={p.redes.titulo} kicker={p.redes.subtitulo} texto={p.redes.texto} />
        <div className="pf-celulares entra">
          {perfis.map((f, i) => (
            <figure key={f.nome} className="pf-celular" style={{ '--i': i }}>
              <img src={f.url} alt={`Perfil de cliente gerido pela ID (${i + 1})`} loading="lazy" />
            </figure>
          ))}
        </div>
      </Secao>

      <Secao className="pf-secao pf-escuro">
        <Cabeca titulo={p.projetos.titulo} />
        <ul className="pf-marcas entra">
          {p.projetos.marcas.map((m, i) => (
            <li key={m.nome} style={{ '--i': i }}>
              {logos[m.arquivo] ? (
                <img src={logos[m.arquivo]} alt={m.nome} loading="lazy" />
              ) : (
                <span className="pf-marca-nome">
                  {m.nome}
                  {m.detalhe && <small>{m.detalhe}</small>}
                </span>
              )}
            </li>
          ))}
        </ul>
      </Secao>

      <Secao className="pf-secao">
        <Cabeca titulo={p.design.titulo} texto={p.design.texto} />
        <div className="pf-posts entra">
          {design.map((f, i) => (
            <figure key={f.nome} className="pf-post" style={{ '--i': i }}>
              <img src={f.url} alt={`Post criado pela ID (${i + 1})`} loading="lazy" />
            </figure>
          ))}
        </div>
        {carrosseis.map((f, i) => (
          <div key={f.nome} className="pf-faixa entra" tabIndex={0} aria-label={`Carrossel ${i + 1}, role para o lado`}>
            <img src={f.url} alt={`Carrossel criado pela ID (${i + 1})`} loading="lazy" />
          </div>
        ))}
      </Secao>

      <Secao className="pf-secao pf-escuro">
        <Cabeca titulo={p.videomaker.titulo} texto={p.videomaker.texto} />
        <Trilho className="pf-videos entra">
          {videos.map((v, i) => <Video key={v.nome} url={v.url} capa={capasVideos[v.nome]} rotulo={`Vídeo produzido pela ID (${i + 1})`} />)}
        </Trilho>
      </Secao>

      <Secao className="pf-secao">
        <Cabeca titulo={p.storymaker.titulo} texto={p.storymaker.texto} />
        <div className="pf-stories entra">
          {stories.map((v, i) => <Video key={v.nome} url={v.url} capa={capasStories[v.nome]} rotulo={`Cobertura em tempo real (${i + 1})`} />)}
        </div>
      </Secao>

      <Secao className="pf-secao">
        <Cabeca titulo={p.resultados.titulo} />
        <div className="pf-resultados entra">
          <div className="pf-aneis">
            {aneis.map((f, i) => <img key={f.nome} src={f.url} alt={ALT_ANEIS[i] || 'Visualizações'} loading="lazy" />)}
          </div>
          <div className="pf-reels">
            {reels.map((f, i) => <img key={f.nome} src={f.url} alt={ALT_REELS[i] || 'Reels'} loading="lazy" />)}
          </div>
        </div>
        <p className="pf-perfis entra">{p.resultados.perfis.map(arroba)}</p>
      </Secao>

      <Secao className="pf-frase pf-escuro">
        <Title as="h2" text={p.frase.texto} className="title-m" />
        <p>{p.frase.autor}</p>
        <Button href={linkInstagram} icon="instagram" variant="linha" {...externo}>Mais trabalhos no @{contato.instagram}</Button>
      </Secao>
    </>
  );
}
