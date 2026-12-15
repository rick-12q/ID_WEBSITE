import { useEffect, useState } from 'react';
import { linkWhatsApp, servicos } from '../content.js';
import { cenas, irPara, ponta, semMovimento } from '../stage.js';
import { Button, externo, Icon, Secao, Title } from './ui.jsx';

const lista = servicos.lista.filter((s) => s.visivel !== false);
const imagensServicos = Object.fromEntries(
  Object.entries(import.meta.glob('../assets/IMAGENS/servicos/*.{jpg,jpeg,png,webp}', { eager: true, query: '?url', import: 'default' }))
    .map(([caminho, url]) => [caminho.split('/').pop().replace(/\.[^.]+$/, ''), url])
);
const slides = [
  ['Social Media 360', 'social-media-360'],
  ['Social Media', 'social-media'],
  ['Consultoria ID', 'consultoria-id'],
  ['Diagnóstico ID', 'diagnostico-id'],
  ['Videomaker', 'videomaker'],
  ['Storymaker', 'storymaker'],
  ['Identidade visual', 'identidade-visual'],
];

export default function Servicos() {
  const [aberto, setAberto] = useState(0);
  const [mexeu, setMexeu] = useState(false);
  const [slide, setSlide] = useState(0);

  useEffect(() => {
    if (semMovimento() || mexeu) return undefined;
    const timer = window.setInterval(() => setSlide((atual) => (atual + 1) % slides.length), 4200);
    return () => window.clearInterval(timer);
  }, [slide, mexeu]);

  useEffect(() => {
    if (!mexeu) return;
    const { x, y } = ponta(aberto < 0 ? 0.5 : (aberto + 0.5) / lista.length);
    irPara({ ...cenas.servicos, x, y }, { ms: 900, recuo: 0.05 });
  }, [aberto, mexeu]);

  // A foto acompanha o serviço aberto
  const mostrar = (nome) => {
    const n = slides.findIndex(([titulo]) => titulo === nome);
    if (n >= 0) setSlide(n);
  };

  const abrir = (nome) => {
    const i = lista.findIndex((s) => s.nome === nome);
    setMexeu(true);
    setAberto(i);
    mostrar(nome);
    const botao = document.getElementById(`servico-${i}`);
    botao.focus({ preventScroll: true });
    setTimeout(() => {
      const r = botao.getBoundingClientRect();
      if (r.top < 100 || r.bottom > window.innerHeight - 220) {
        window.scrollTo({ top: window.scrollY + r.top - 120, behavior: semMovimento() ? 'auto' : 'smooth' });
      }
    }, 520);
  };

  const atual = slides[slide];
  const irSlide = (direcao) => setSlide((slide + direcao + slides.length) % slides.length);

  return (
    <>
      <div className="tela servicos">
        <div className="servicos-copy">
          <Title text={servicos.titulo} className="title-m" />
          <div className="entra">
            <p className="corrido">{servicos.texto}</p>
            <div className="atalhos">
              {servicos.atalhos.filter((a) => lista.some((s) => s.nome === a.servico)).map((a) => (
                <button key={a.frase} aria-pressed={lista[aberto]?.nome === a.servico} onClick={() => abrir(a.servico)}>
                  {a.frase}
                </button>
              ))}
            </div>
            <div className="servicos-carrossel" aria-label="Galeria de serviços">
              <div className="servico-imagem">
                {imagensServicos[atual[1]] ? (
                  <img src={imagensServicos[atual[1]]} alt={`Imagem ilustrativa de ${atual[0]}`} />
                ) : (
                  <div className="servico-placeholder">
                    <span>Imagem em breve</span>
                    <strong>{atual[0]}</strong>
                  </div>
                )}
              </div>
              <div className="servico-controles">
                <span className="servico-nome">{atual[0]}</span>
                <button type="button" onClick={() => irSlide(-1)} aria-label="Imagem anterior"><Icon name="anterior" size={18} /></button>
                <div className="servico-pontos" aria-label={`Imagem ${slide + 1} de ${slides.length}`}>
                  {slides.map((item, i) => (
                    <button key={item[1]} type="button" className={i === slide ? 'ativo' : ''} onClick={() => setSlide(i)} aria-label={`Mostrar ${item[0]}`} aria-current={i === slide ? 'true' : undefined} />
                  ))}
                </div>
                <button type="button" onClick={() => irSlide(1)} aria-label="Próxima imagem"><Icon name="proximo" size={18} /></button>
              </div>
            </div>
          </div>
        </div>
        <ul className="lista entra">
          {lista.map((s, i) => {
            const ativo = aberto === i;
            return (
              <li key={s.nome} className={ativo ? 'is-aberto' : ''}>
                <h2>
                  <button id={`servico-${i}`} aria-expanded={ativo} aria-controls={`painel-${i}`} onClick={() => {
                    setMexeu(true);
                    setAberto(ativo ? -1 : i);
                    if (!ativo) mostrar(s.nome);
                  }}>
                    <span>{s.nome}</span><i className="sinal" aria-hidden="true" />
                  </button>
                </h2>
                <div id={`painel-${i}`} role="region" aria-labelledby={`servico-${i}`} className="painel" inert={ativo ? undefined : ''}>
                  <div>
                    <p>{s.texto}</p>
                    <Button href={linkWhatsApp(`Oi, ID! Vim pelo site e quero saber mais sobre ${s.nome}.`)} icon="whatsapp" className="btn-p" {...externo}>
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
