import { useEffect, useRef, useState } from 'react';
import { contato, linkInstagram, linkWhatsApp } from '../content.js';
import { Link } from '../router.jsx';
import { rotas } from '../routes.js';
import { Monogram } from './Logo.jsx';
import { externo, Icon } from './ui.jsx';

export default function Header({ path, menu, setMenu }) {
  const [rolou, setRolou] = useState(false);
  const botao = useRef(null);
  const claro = path === 'para-quem' || path === 'jornada' || path === 'contato';

  useEffect(() => {
    const ver = () => setRolou(window.scrollY > 8);
    ver();
    window.addEventListener('scroll', ver, { passive: true });
    return () => window.removeEventListener('scroll', ver);
  }, []);

  useEffect(() => {
    if (!menu) return;
    const esc = (e) => {
      if (e.key !== 'Escape') return;
      setMenu(false);
      botao.current?.focus();
    };
    // Ao voltar para uma tela larga, o menu de celular não tem mais função
    const larga = window.matchMedia('(min-width: 1000px)');
    const fechar = () => larga.matches && setMenu(false);
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', esc);
    larga.addEventListener('change', fechar);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', esc);
      larga.removeEventListener('change', fechar);
    };
  }, [menu, setMenu]);

  return (
    <header className={`topo ${rolou ? 'is-rolado' : ''} ${menu ? 'is-menu' : ''} ${path === '' ? 'is-solido' : ''}`}>
      <div className="topo-barra">
        <Link to="" className="topo-logo" aria-label="ID, página inicial" onClick={() => setMenu(false)}>
          <Monogram height={48} onDark={claro} />
        </Link>

        <nav className="topo-nav" aria-label="Principal">
          {rotas.slice(1).map((r) => (
            <Link key={r.path} to={r.path} aria-current={path === r.path ? 'page' : undefined}>
              {r.nome}
            </Link>
          ))}
        </nav>

        <div className="topo-contato">
          <a className="topo-insta" href={linkInstagram} {...externo} aria-label={`Instagram @${contato.instagram}`}>
            <Icon name="instagram" size={22} />
          </a>
          <a className="topo-whats" href={linkWhatsApp()} {...externo} aria-label={`WhatsApp ${contato.whatsappTexto}`}>
            <Icon name="whatsapp" size={20} />
            {contato.whatsappTexto}
          </a>
        </div>

        <button ref={botao} id="abrir-menu" className="topo-menu" aria-expanded={menu} aria-controls="menu" onClick={() => setMenu(!menu)}>
          {menu ? 'Fechar' : 'Menu'}
          <span className="topo-traco" aria-hidden="true" />
        </button>
      </div>

      <div className="menu-fundo" onClick={() => setMenu(false)} aria-hidden="true" />
      <nav id="menu" className="menu" aria-label="Menu" inert={menu ? undefined : ''}>
        {rotas.map((r, i) => (
          <Link
            key={r.path}
            to={r.path}
            style={{ '--i': i }}
            aria-current={path === r.path ? 'page' : undefined}
            onClick={() => setMenu(false)}
          >
            <b>{r.nome}</b>
            <span>{r.resumo}</span>
          </Link>
        ))}
      </nav>
    </header>
  );
}
