import { hero, inicio, linkWhatsApp } from '../content.js';
import { Link } from '../router.jsx';
import { rotas } from '../routes.js';
import { Button, externo, Icon, Secao, Title } from './ui.jsx';

export default function Hero() {
  return (
    <>
      <div className="tela hero">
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

      <Secao className="duas">
        <div>
          <Title as="h2" text={inicio.titulo} className="title-m" />
          <p className="corrido entra">{inicio.texto}</p>
        </div>
        <div className="entra">
          <h3 className="rotulo">{inicio.guia}</h3>
          <ul className="guia">
            {rotas.slice(1, -1).map((r) => (
              <li key={r.path}>
                <Link to={r.path}>
                  <span>
                    <strong>{r.nome}</strong>
                    {r.resumo}
                  </span>
                  <Icon name="proximo" size={26} />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </Secao>
    </>
  );
}
