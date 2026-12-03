import { contato, hero, nav } from '../content.js';
import { Wordmark } from './Logo.jsx';
import { Icon } from './ui.jsx';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-grid">
        <div className="footer-brand">
          <Wordmark width={220} onDark />
          <p className="footer-sign">{hero.assinatura.join(' ')}</p>
        </div>

        <nav className="footer-nav" aria-label="Rodapé">
          {nav.map((item) => (
            <a key={item.href} href={item.href}>
              {item.label}
            </a>
          ))}
          <a href="#contato">Contato</a>
        </nav>

        <div className="footer-info">
          <a className="footer-insta" href={`https://instagram.com/${contato.instagram}`} target="_blank" rel="noopener">
            <Icon name="instagram" size={22} />@{contato.instagram}
          </a>
          <span className="footer-city">
            <Icon name="pin" size={18} />
            {contato.cidade}
          </span>
        </div>
      </div>
      <div className="container footer-bottom">
        <span>© {new Date().getFullYear()} ID · Agência Identidade</span>
        <span>Feito por Isa &amp; Duda ✦</span>
      </div>
    </footer>
  );
}
