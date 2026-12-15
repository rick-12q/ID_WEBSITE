import { contato, linkInstagram, linkWhatsApp } from '../content.js';
import { externo, Icon } from './ui.jsx';

// Celular: contato sempre ao alcance do polegar. No computador ele fica no topo (Header).
export default function Dock() {
  return (
    <div className="dock">
      <a className="dock-insta" href={linkInstagram} {...externo} aria-label={`Instagram @${contato.instagram}`}>
        <Icon name="instagram" size={20} />@{contato.instagram}
      </a>
      <a className="dock-whats" href={linkWhatsApp()} {...externo} aria-label={`WhatsApp ${contato.whatsappTexto}`}>
        <Icon name="whatsapp" size={21} />
        WhatsApp
      </a>
    </div>
  );
}
