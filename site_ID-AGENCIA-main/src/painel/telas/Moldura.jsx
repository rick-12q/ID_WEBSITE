import { Monogram, Wordmark } from '../../components/Logo.jsx';
import { ArrowLeft } from 'lucide-react';
import { Titulo, URL_SITE } from '../ui.jsx';

// Moldura das telas de acesso: coluna da marca + formulário.
export default function Moldura({ titulo, texto, etapa, children }) {
  return (
    <div className="acesso">
      <section className="acesso-marca" aria-hidden="true">
        <Monogram height={120} onDark />
        <p className="acesso-frase">
          Você aprova.
          <br />
          <em>O resto é com a gente.</em>
        </p>
      </section>
      <main className="acesso-form">
        <a className="acesso-voltar" href={URL_SITE}>
          <ArrowLeft size={18} aria-hidden="true" />
          <span>Voltar para o site</span>
        </a>
        <div className="acesso-caixa">
          <div className="acesso-logo"><Wordmark width={168} /></div>
          {etapa && <span className="rotulo">{etapa}</span>}
          <Titulo texto={titulo} />
          {texto && <p className="acesso-texto">{texto}</p>}
          {children}
          <p className="acesso-privacidade">
            Este painel usa só um cookie essencial, para manter você conectada com segurança. Nada de rastreamento.
          </p>
        </div>
      </main>
    </div>
  );
}
