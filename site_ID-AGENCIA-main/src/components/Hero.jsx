import { hero, linkWhatsApp } from '../content.js';
import { Link } from '../router.jsx';
import { Button, externo, Title } from './ui.jsx';

export default function Hero() {
  return (
    <div className="hero">
      <Title text={hero.titulo} />
      <div className="hero-pe entra">
        <p>{hero.subtitulo}</p>
        <div className="acoes">
          <Button href={linkWhatsApp()} icon="whatsapp" {...externo}>
            {hero.cta}
          </Button>
          <Button as={Link} to="servicos" variant="linha">
            {hero.ctaSecundario}
          </Button>
        </div>
      </div>
    </div>
  );
}
