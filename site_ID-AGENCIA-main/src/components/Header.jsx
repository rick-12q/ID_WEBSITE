import { useEffect } from 'react';
import { contato } from '../content.js';
import { Link } from '../router.jsx';
import { rotas } from '../routes.js';
import { LogoIcon, Monogram } from './Logo.jsx';

export default function Header({ path, menu, setMenu }) {
  const claro = path === 'para-quem' || path === 'jornada' || path === 'contato';

  useEffect(() => {
    if (!menu) return;
    const esc = (e) => {
      if (e.key !== 'Escape') return;
      setMenu(false);
      document.getElementById('abrir-menu')?.focus();
    };
    // Ao voltar para uma tela larga, o menu de celular não tem mais função
    const larga = window.matchMedia('(min-width: 900px)');
    const fechar = () => larga.matches && setMenu(false);
    document.body.style.overflow = 'hidden';
    document.querySelector('.menu a')?.focus();
    window.addEventListener('keydown', esc);
    larga.addEventListener('change', fechar);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', esc);
      larga.removeEventListener('change', fechar);
    };
  }, [menu, setMenu]);

  return (
    <>
      <header className="topo" inert={menu ? '' : undefined}>
        <Link to="" className="topo-logo" aria-label="ID, página inicial">
          {claro ? <Monogram height={52} onDark /> : <Monogram height={52} />}
        </Link>
        <nav className="topo-nav" aria-label="Principal">
          {rotas.slice(1).map((r) => (
            <Link key={r.path} to={r.path} aria-current={path === r.path ? 'page' : undefined}>
              {r.nome}
            </Link>
          ))}
        </nav>
      </header>

      <div id="menu" className={`menu ${menu ? 'is-aberto' : ''}`} inert={menu ? undefined : ''}>
        <nav aria-label="Menu">
          {rotas.map((r, i) => (
            <Link
              key={r.path}
              to={r.path}
              style={{ '--i': i }}
              aria-current={path === r.path ? 'page' : undefined}
              onClick={() => setMenu(false)}
            >
              {r.nome}
            </Link>
          ))}
        </nav>
        <p>
          <LogoIcon height={28} /> Agência Identidade, {contato.cidade}
        </p>
      </div>
    </>
  );
}
