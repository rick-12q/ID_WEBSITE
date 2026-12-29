import { useEffect, useRef, useState } from 'react';
import { contato, linkInstagram, linkWhatsApp } from '../content.js';
import { Link } from '../router.jsx';
import { rotas } from '../routes.js';
import { Monogram } from './Logo.jsx';
import { externo, Icon } from './ui.jsx';

// Endereço do painel: no build do Cloudflare é o mesmo site; no GitHub Pages, o projeto painel-id.pages.dev.
const PAINEL_URL = import.meta.env.VITE_PAINEL_URL || (import.meta.env.BASE_URL === '/' ? '/painel/' : 'https://painel-id.pages.dev/painel/');

// Quem está logado no painel (só quando site e painel estão no mesmo endereço, como no Cloudflare).
function useUsuarioDoPainel() {
  const [eu, setEu] = useState(null);
  useEffect(() => {
    if (import.meta.env.BASE_URL !== '/') return undefined;
    let ativo = true;
    fetch('/api/eu', { credentials: 'same-origin' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => ativo && d?.logado && setEu(d))
      .catch(() => {});
    return () => {
      ativo = false;
    };
  }, []);
  return eu;
}

function Avatar({ eu }) {
  const [falhou, setFalhou] = useState(false);
  const inicial = (eu.nome || 'ID').trim().slice(0, 1).toUpperCase();
  if (eu.tem_logo && eu.cliente_id && !falhou) {
    return <img className="avatar" src={`/api/clientes/${eu.cliente_id}/logo`} alt="" onError={() => setFalhou(true)} />;
  }
  return <span className="avatar avatar-inicial" aria-hidden="true">{inicial}</span>;
}

const IconeCadeado = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="4" y="10" width="16" height="11" rx="3" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></svg>
);

export default function Header({ path, menu, setMenu }) {
  const [rolou, setRolou] = useState(false);
  const botao = useRef(null);
  const claro = path === 'jornada' || path === 'contato';
  const eu = useUsuarioDoPainel();
  const rotuloPainel = eu ? `Meu painel${eu.nome ? `, ${eu.nome}` : ''}` : 'Área do cliente';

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
        <a className={`topo-cliente ${eu ? 'logado' : ''}`} href={PAINEL_URL} aria-label={rotuloPainel}>
          {eu ? <Avatar eu={eu} /> : <IconeCadeado />}
          <span className="topo-cliente-texto">{eu ? 'Meu painel' : 'Área do cliente'}</span>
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
        <a className="menu-cliente" href={PAINEL_URL} onClick={() => setMenu(false)}>
          {eu ? <Avatar eu={eu} /> : <IconeCadeado />}
          {eu ? 'Meu painel' : 'Área do cliente'}
        </a>
        {rotas.map((r, i) => (
          <Link key={r.path || 'home'} to={r.path} style={{ '--i': i }} aria-current={path === r.path ? 'page' : undefined} onClick={() => setMenu(false)}>
            <b>{r.nome}</b><span>{r.resumo}</span>
          </Link>
        ))}
        <div className="menu-contato">
          <a href={linkWhatsApp()} {...externo}>
            <Icon name="whatsapp" size={17} /><span>WhatsApp</span>
          </a>
          <a href={linkInstagram} {...externo}>
            <Icon name="instagram" size={17} /><span>Instagram</span>
          </a>
        </div>
      </nav>
    </header>
  );
}
