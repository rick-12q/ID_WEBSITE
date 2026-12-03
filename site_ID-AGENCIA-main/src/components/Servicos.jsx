import { useEffect, useRef, useState } from 'react';
import { servicos } from '../content.js';
import { Icon, Label, Reveal, Title } from './ui.jsx';

const slug = (t) =>
  'servico-' +
  t
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

const num = (i) => String(i + 1).padStart(2, '0');

// Leitura com rolagem, no mesmo modelo do brandbook: índice fixo à esquerda, conteúdo à direita
export default function Servicos() {
  const lista = servicos.lista.filter((s) => s.visivel !== false);
  const [ativo, setAtivo] = useState(slug(lista[0].nome));
  const indiceRef = useRef(null);

  // Marca no índice o serviço que está no meio da tela
  useEffect(() => {
    if (!('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setAtivo(e.target.id)),
      { rootMargin: '-45% 0px -50% 0px' }
    );
    lista.forEach((s) => {
      const el = document.getElementById(slug(s.nome));
      if (el) io.observe(el);
    });
    return () => io.disconnect();
  }, []);

  // No celular o índice é uma faixa horizontal: mantém o item ativo à vista
  useEffect(() => {
    const nav = indiceRef.current;
    const link = nav?.querySelector(`[href="#${ativo}"]`);
    if (nav && link && nav.scrollWidth > nav.clientWidth) {
      nav.scrollTo({ left: link.offsetLeft - 16, behavior: 'smooth' });
    }
  }, [ativo]);

  return (
    <section className="section" id="servicos">
      <div className="container">
        <Reveal className="section-head">
          <Label>Serviços</Label>
          <Title text={servicos.titulo} />
        </Reveal>

        <div className="leitura">
          <aside className="leitura-indice">
            <nav ref={indiceRef} aria-label="Serviços">
              {lista.map((s, i) => {
                const id = slug(s.nome);
                return (
                  <a key={id} href={`#${id}`} aria-current={ativo === id ? 'true' : undefined}>
                    {num(i)} · {s.nome}
                  </a>
                );
              })}
            </nav>
            <p className="leitura-ajuda">
              {servicos.ajuda}
              <a href="#contato">
                Vamos conversar <Icon name="arrow" size={14} />
              </a>
            </p>
          </aside>

          <div className="leitura-conteudo">
            {lista.map((s, i) => (
              <article key={s.nome} id={slug(s.nome)} className="servico">
                <span className="servico-num">{num(i)}</span>
                <div>
                  <span className="label">{s.paraQuem}</span>
                  <h3 className="servico-nome">{s.nome}</h3>
                  <p className="servico-texto">{s.texto}</p>
                  {s.inclui && (
                    <ul className="servico-inclui" aria-label="O que inclui">
                      {s.inclui.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  )}
                </div>
              </article>
            ))}
            <p className="servicos-nota">{servicos.nota}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
