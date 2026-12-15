import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import Contato from './components/Contato.jsx';
import Dock from './components/Dock.jsx';
import Header from './components/Header.jsx';
import Hero from './components/Hero.jsx';
import Jornada from './components/Jornada.jsx';
import Portfolio from './components/Portfolio.jsx';
import Publico from './components/Publico.jsx';
import Servicos from './components/Servicos.jsx';
import Sobre from './components/Sobre.jsx';
import Stage from './components/Stage.jsx';
import { Icon } from './components/ui.jsx';
import { jornada } from './content.js';
import { Link, navegar, proxima, usePath } from './router.jsx';
import { rotas } from './routes.js';
import { cenaEtapa, cenas, irPara, semMovimento } from './stage.js';

const paginas = {
  '': Hero,
  'para-quem': Publico,
  servicos: Servicos,
  jornada: Jornada,
  cases: Portfolio,
  sobre: Sobre,
  contato: Contato,
};

export default function App() {
  const endereco = usePath();
  const path = endereco in paginas ? endereco : '';
  const [visivel, setVisivel] = useState(path);
  const [menu, setMenu] = useState(false);
  const primeira = useRef(true);
  const saindo = path !== visivel;

  // Endereço que não existe volta para o início
  useEffect(() => {
    if (!(endereco in paginas)) navegar('');
  }, [endereco]);

  // A câmera sai na hora; o conteúdo troca logo depois
  useEffect(() => {
    const cena = path === 'jornada' ? cenaEtapa(0, jornada.etapas.length) : cenas[path];
    irPara(cena);
    const raiz = document.documentElement;
    raiz.style.setProperty('--bg', cena.bg);
    raiz.style.setProperty('--ink', cena.ink);
    raiz.style.setProperty('--azul', cena.I);
    raiz.style.setProperty('--verde', cena.d);
    raiz.style.colorScheme = cena.ink === '#F7F6F2' ? 'dark' : 'light';
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', cena.bg);
    document.title = rotas.find((r) => r.path === path).titulo;
    setMenu(false);
    const t = setTimeout(() => setVisivel(path), semMovimento() ? 0 : 280);
    return () => clearTimeout(t);
  }, [path]);

  useLayoutEffect(() => {
    if (primeira.current) {
      primeira.current = false;
      return;
    }
    window.scrollTo(0, 0);
    document.querySelector('[data-foco]')?.focus({ preventScroll: true });
  }, [visivel]);

  const Pagina = paginas[visivel];

  return (
    <>
      <a className="skip" href="#conteudo">
        Pular para o conteúdo
      </a>
      <Stage />
      <Header path={path} menu={menu} setMenu={setMenu} />
      <main id="conteudo" className={`pagina pagina-${visivel || 'inicio'} ${saindo ? 'is-saindo' : ''}`} key={visivel} inert={menu ? '' : undefined}>
        <Pagina />
        {visivel && (
          <Link className="seguinte" to={proxima(visivel).path}>
            {proxima(visivel).nome}
            <Icon name="proximo" size={26} />
          </Link>
        )}
      </main>
      <Dock path={path} menu={menu} setMenu={setMenu} />
    </>
  );
}
