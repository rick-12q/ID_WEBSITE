import { publico } from '../content.js';
import Segmentos from './Segmentos.jsx';
import { fotos, Secao, Title } from './ui.jsx';

export default function Publico() {
  return (
    <>
      <div className="tela publico">
        <div className="publico-topo">
          <Title text={publico.titulo} className="title-m" />
          <p className="corrido entra">{publico.texto}</p>
        </div>
        <Segmentos />
      </div>
      {fotos.equipe && (
        <Secao className="faixa-foto" aria-label="A equipe da ID">
          <img src={fotos.equipe} alt="Duda, Isa e a equipe da ID em estúdio" width="2000" height="1126" loading="lazy" />
        </Secao>
      )}
    </>
  );
}
