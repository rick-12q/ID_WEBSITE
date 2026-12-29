import { useEffect, useRef, useState } from 'react';
import { contato, linkInstagram, portfolioPagina as p } from '../content.js';
import { semMovimento } from '../stage.js';
import { Button, externo, Secao, Title } from './ui.jsx';

// Mídias editáveis em Fotos/05-Portfolio. Basta soltar o arquivo na pasta certa: a ordem é a do nome do arquivo.
const ler = (imagens) =>
  Object.entries(imagens)
    .sort(([a], [b]) => a.localeCompare(b, 'pt-BR', { numeric: true }))
    .map(([caminho, url]) => ({ url, nome: caminho.split('/').pop().replace(/\.[^.]+$/, '') }));
const videos = ler(import.meta.glob('../../Fotos/05-Portfolio/videos/*.{mp4,webm}', { eager: true, query: '?url', import: 'default' }));
const capasVideo = Object.fromEntries(ler(import.meta.glob('../../Fotos/05-Portfolio/videos/*.{jpg,jpeg,png,webp}', { eager: true, query: '?url', import: 'default' })).map((c) => [c.nome, c.url]));
const logos = Object.fromEntries(ler(import.meta.glob('../../Fotos/05-Portfolio/logos/*.{svg,png,webp,jpg}', { eager: true, query: '?url', import: 'default' })).map((l) => [l.nome, l.url]));
const paginas = ler(import.meta.glob('../../Fotos/05-Portfolio/paginas/*.{jpg,jpeg,png,webp}', { eager: true, query: '?url', import: 'default' }));
// Enquanto não houver vídeos, a vitrine usa as imagens dos serviços de audiovisual
const reservas = ler(import.meta.glob('../../Fotos/03-Servicos/{videomaker,storymaker,social-media-360}.webp', { eager: true, query: '?url', import: 'default' }));
const reservasPaginas = ler(import.meta.glob('../../Fotos/03-Servicos/{identidade-visual,social-media,consultoria-id,diagnostico-id}.webp', { eager: true, query: '?url', import: 'default' }));

const rotulo = (nome) => nome.replace(/^\d+[-_ ]*/, '').replace(/[-_]+/g, ' ');

// Vídeo que só toca quando aparece na tela (sem som, em loop) e pausa ao sair. Sem movimento: fica a capa.
function Video({ url, nome }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || semMovimento()) return undefined;
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? el.play().catch(() => {}) : el.pause()), { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <figure className="pf-video">
      <video ref={ref} src={url} poster={capasVideo[nome]} muted loop playsInline preload="metadata" aria-label={rotulo(nome)} />
      <figcaption>{rotulo(nome)}</figcaption>
    </figure>
  );
}

function Paleta({ marca, cores }) {
  const [copiada, setCopiada] = useState(null);
  return (
    <article className="pf-paleta">
      <div className="pf-cores">
        {cores.map((c) => (
          <button
            key={c}
            type="button"
            style={{ '--cor': c }}
            onClick={() => {
              navigator.clipboard?.writeText(c).catch(() => {});
              setCopiada(c);
              setTimeout(() => setCopiada(null), 1400);
            }}
            aria-label={`Copiar a cor ${c}`}
          >
            <span>{copiada === c ? 'Copiado' : c}</span>
          </button>
        ))}
      </div>
      <h3>{marca}</h3>
    </article>
  );
}

export default function PortfolioPagina() {
  const vitrine = videos.length ? videos : null;
  return (
    <>
      <div className="tela pf-abertura">
        <div>
          <Title text={p.titulo} />
          <p className="corrido entra">{p.texto}</p>
          <nav className="pf-indice entra" aria-label="Seções do portfólio">
            {Object.entries(p.secoes).map(([id, s]) => (
              <a key={id} href={`#pf-${id}`}>{s.titulo.replace(/\*/g, '')}</a>
            ))}
          </nav>
        </div>
      </div>

      <Secao id="pf-videos" className="pf-secao">
        <div className="pf-cabeca">
          <Title as="h2" text={p.secoes.videos.titulo} className="title-m" />
          <p>{p.secoes.videos.texto}</p>
        </div>
        <div className="pf-videos entra">
          {vitrine
            ? vitrine.map((v) => <Video key={v.nome} {...v} />)
            : reservas.map((r) => (
                <figure className="pf-video" key={r.nome}>
                  <img src={r.url} alt="" loading="lazy" />
                  <figcaption>{rotulo(r.nome)}</figcaption>
                </figure>
              ))}
        </div>
      </Secao>

      <Secao id="pf-marcas" className="pf-secao pf-escuro">
        <div className="pf-cabeca">
          <Title as="h2" text={p.secoes.marcas.titulo} className="title-m" />
          <p>{p.secoes.marcas.texto}</p>
        </div>
        <ul className="pf-marcas entra">
          {p.marcas.map((m, i) => (
            <li key={m.nome} style={{ '--i': i }}>
              {logos[m.arquivo] ? <img src={logos[m.arquivo]} alt={m.nome} loading="lazy" /> : <span className="pf-marca-nome">{m.nome}</span>}
            </li>
          ))}
        </ul>
      </Secao>

      <Secao id="pf-paletas" className="pf-secao">
        <div className="pf-cabeca">
          <Title as="h2" text={p.secoes.paletas.titulo} className="title-m" />
          <p>{p.secoes.paletas.texto}</p>
        </div>
        <div className="pf-paletas entra">
          {p.paletas.map((pal) => <Paleta key={pal.marca} {...pal} />)}
        </div>
      </Secao>

      <Secao id="pf-paginas" className="pf-secao">
        <div className="pf-cabeca">
          <Title as="h2" text={p.secoes.paginas.titulo} className="title-m" />
          <p>{p.secoes.paginas.texto}</p>
        </div>
        {(paginas.length ? paginas : reservasPaginas).length > 0 && (
          <div className="pf-paginas entra">
            {(paginas.length ? paginas : reservasPaginas).map((pg) => (
              <figure key={pg.nome} className="pf-pagina">
                <img src={pg.url} alt={rotulo(pg.nome)} loading="lazy" />
                <figcaption>{rotulo(pg.nome)}</figcaption>
              </figure>
            ))}
          </div>
        )}
        <div className="pf-insta entra">
          <Button href={linkInstagram} icon="instagram" variant="linha" {...externo}>{p.instagram} · @{contato.instagram}</Button>
        </div>
      </Secao>
    </>
  );
}
