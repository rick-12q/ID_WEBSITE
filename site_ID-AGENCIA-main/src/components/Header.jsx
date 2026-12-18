import { useEffect, useRef, useState } from 'react';
import { contato, linkInstagram, linkWhatsApp } from '../content.js';
import { Link } from '../router.jsx';
import { rotas } from '../routes.js';
import { Monogram } from './Logo.jsx';
import { externo, Icon } from './ui.jsx';

// Endereço do painel: no build do Cloudflare é o mesmo site; no GitHub Pages, o projeto painel-id.pages.dev.
const PAINEL_URL = import.meta.env.VITE_PAINEL_URL || (import.meta.env.BASE_URL === '/' ? '/painel/' : 'https://painel-id.pages.dev/painel/');

export default function Header({ path, menu, setMenu }) {
  const [rolou, setRolou] = useState(false);
  const botao = useRef(null);
  const claro = path === 'jornada' || path === 'contato';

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
          {rotas.map((r) => (
            <Link key={r.path || 'home'} to={r.path} aria-current={path === r.path ? 'page' : undefined}>
              {r.nome}
            </Link>
          ))}
        </nav>
        <a className="topo-cliente" href={PAINEL_URL}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="4" y="10" width="16" height="11" rx="3" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></svg>
          Área do cliente
        </a>
        <div className="topo-contato">
          <a className="topo-insta" href={linkInstagram} {...externo} aria-label={`Instagram @${contato.instagram}`}>
            <Icon name="instagram" size={22} />
          </a>
          <a className="topo-whats" href={linkWhatsApp()} {...externo} aria-label={`WhatsApp ${contato.whatsappTexto}`}>
            <Icon name="whatsapp" size={20} />{contato.whatsappTexto}
          </a>
        </div>
        <a className="topo-zap" href={linkWhatsApp()} {...externo} aria-label={`WhatsApp ${contato.whatsappTexto}`}>
          <Icon name="whatsapp" size={22} />
        </a>

        <button ref={botao} id="abrir-menu" className="topo-menu" aria-expanded={menu} aria-controls="menu" onClick={() => setMenu(!menu)}>
          {menu ? 'Fechar' : 'Menu'}<span className="topo-traco" aria-hidden="true" />
        </button>
      </div>
      <div className="menu-fundo" onClick={() => setMenu(false)} aria-hidden="true" />
      <nav id="menu" className="menu" aria-label="Menu" inert={menu ? undefined : ''}>
        {rotas.map((r, i) => (
          <Link key={r.path || 'home'} to={r.path} style={{ '--i': i }} aria-current={path === r.path ? 'page' : undefined} onClick={() => setMenu(false)}>
            <b>{r.nome}</b><span>{r.resumo}</span>
          </Link>
        ))}
        <a className="menu-cliente" href={PAINEL_URL} onClick={() => setMenu(false)}>Área do cliente</a>
        <div className="menu-contato">
          <a href={linkWhatsApp()} {...externo}>
            <Icon name="whatsapp" size={20} /> WhatsApp
          </a>
          <a href={linkInstagram} {...externo}>
            <Icon name="instagram" size={20} /> @{contato.instagram}
          </a>
        </div>
      </nav>
    </header>
  );
}
