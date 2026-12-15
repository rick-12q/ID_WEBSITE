import { contato, linkInstagram, linkWhatsApp } from '../content.js';
import { Link, proxima } from '../router.jsx';
import { externo, Icon } from './ui.jsx';

// Contato sempre à mão, em todas as páginas. No celular é a barra do polegar, com o menu junto.
export default function Dock({ path, menu, setMenu }) {
  const seguinte = proxima(path);

  return (
    <div className={`dock ${path === 'contato' ? 'dock-contato' : ''}`}>
      <button id="abrir-menu" className="dock-menu" aria-expanded={menu} aria-controls="menu" onClick={() => setMenu(!menu)}>
        <span className="dock-traco" aria-hidden="true" />
        {menu ? 'Fechar' : 'Menu'}
      </button>
      <a className="dock-insta" href={linkInstagram} {...externo} aria-label={`Instagram @${contato.instagram}`}>
        <Icon name="instagram" size={20} />
        <span>@{contato.instagram}</span>
      </a>
      <a className="dock-whats" href={linkWhatsApp()} {...externo} aria-label={`WhatsApp ${contato.whatsappTexto}`}>
        <Icon name="whatsapp" size={21} />
        <span className="so-largo">{contato.whatsappTexto}</span>
        <span className="so-estreito">WhatsApp</span>
      </a>
      <Link className="dock-proxima" to={seguinte.path}>
        <span>{seguinte.nome}</span>
        <Icon name="proximo" size={22} />
      </Link>
    </div>
  );
}
