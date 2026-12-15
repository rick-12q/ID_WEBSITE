import { contato, fecho, linkInstagram, linkWhatsApp } from '../content.js';
import { Link, proxima } from '../router.jsx';
import { rotas } from '../routes.js';
import { Wordmark } from './Logo.jsx';
import { Button, externo, Icon, Secao, Title } from './ui.jsx';

// Fim de toda página: para onde ir agora e como falar com a ID
export default function Fecho({ path }) {
  const seguinte = proxima(path);
  return (
    <>
      {path !== 'contato' && (
        <Link className="seguinte" to={seguinte.path}>
          <span>
            <small>Próxima página</small>
            <strong>{seguinte.nome}</strong>
            <span>{seguinte.resumo}</span>
          </span>
          <Icon name="proximo" size={40} />
        </Link>
      )}
      <footer className="fecho">
        {path !== 'contato' && (
          <Secao className="fecho-chamada" aria-label="Fale com a ID">
            <div>
              <Title as="h2" text={fecho.titulo} className="title-m" />
              <p>{fecho.texto}</p>
            </div>
            <div className="acoes">
              <Button href={linkWhatsApp()} icon="whatsapp" {...externo}>
                {contato.whatsappTexto}
              </Button>
              <Button href={linkInstagram} icon="instagram" variant="linha" {...externo}>
                @{contato.instagram}
              </Button>
            </div>
          </Secao>
        )}
        <div className="fecho-pe">
          <Wordmark width={170} onDark />
          <nav aria-label="Rodapé">
            {rotas.map((r) => (
              <Link key={r.path} to={r.path}>
                {r.nome}
              </Link>
            ))}
          </nav>
          <p>
            {contato.cidade}. © {new Date().getFullYear()} ID
          </p>
        </div>
      </footer>
    </>
  );
}
