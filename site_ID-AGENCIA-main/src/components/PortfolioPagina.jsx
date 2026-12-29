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
const equipe = porNome(ler(import.meta.glob('../../Fotos/05-Portfolio/equipe/*.{webp,jpg,jpeg,png}', { eager: true, query: '?url', import: 'default' })));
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

// Vídeo vertical: toca sem som quando aparece na tela e pausa ao sair. O botão liga o som.
function Video({ url, capa, rotulo, classe = '' }) {
  const ref = useRef(null);
  const [som, setSom] = useState(false);
  const parado = semMovimento();
  useEffect(() => {
    const el = ref.current;
    if (!el || parado) return undefined;
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? el.play().catch(() => {}) : el.pause()), { threshold: 0.4 });
    io.observe(el);
    return () => io.disconnect();
  }, [parado]);
  return (
    <figure className={`pf-video ${classe}`}>
      <video ref={ref} src={url} poster={capa} muted={!som} loop playsInline preload="none" aria-label={rotulo} controls={parado} />
      {!parado && (
        <button
          type="button"
          className="pf-som"
          aria-pressed={som}
          aria-label={som ? 'Desligar o som' : 'Ligar o som'}
          onClick={() => {
            setSom((v) => !v);
            ref.current?.play().catch(() => {});
          }}
        >
          <Icon name={som ? 'som' : 'mudo'} size={18} />
        </button>
      )}
    </figure>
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
        <Cabeca titulo={p.cabeca.titulo} />
        <div className="pf-socias entra">
          {p.cabeca.pessoas.map((s, i) => (
            <figure key={s.nome} style={{ '--i': i }}>
              {equipe[s.arquivo] && <img src={equipe[s.arquivo]} alt={s.nome} loading="lazy" />}
              <figcaption>
                <strong>{s.nome}</strong>
                {arroba(s.instagram)}
              </figcaption>
            </figure>
          ))}
        </div>
      </Secao>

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
        <div className="pf-videos entra">
          {videos.map((v, i) => <Video key={v.nome} url={v.url} capa={capasVideos[v.nome]} rotulo={`Vídeo produzido pela ID (${i + 1})`} />)}
        </div>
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
