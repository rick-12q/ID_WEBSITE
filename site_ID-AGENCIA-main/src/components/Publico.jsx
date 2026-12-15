import { publico } from '../content.js';
import { Link } from '../router.jsx';
import { Icon, Secao, Title } from './ui.jsx';

export default function Publico() {
  return (
    <>
      <div className="tela publico">
        <div className="publico-topo">
          <Title text={publico.titulo} className="title-m" />
          <p className="corrido entra">{publico.texto}</p>
        </div>
        <div>
          <h2 className="rotulo entra">{publico.segmentosTitulo}</h2>
          {/* Cada segmento leva ao contato com a opção já marcada */}
          <ul className="segmentos">
            {publico.segmentos.map((s, i) => (
              <li key={s.nome} style={{ '--i': i }}>
                <Link to="contato" query={`?segmento=${encodeURIComponent(s.segmento)}`}>
                  <strong>{s.nome}</strong>
                  <span>{s.texto}</span>
                  <em>
                    <span>Falar com a ID</span>
                    <Icon name="estrela" size={22} />
                  </em>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <Secao className="duas">
        <div>
          <Title as="h2" text={publico.sinaisTitulo} className="title-m" />
          <ul className="sinais entra">
            {publico.sinais.map((s) => (
              <li key={s}>
                <Icon name="estrela" size={22} />
                {s}
              </li>
            ))}
          </ul>
        </div>
        <div className="entra">
          <h2 className="rotulo">{publico.diferencialTitulo}</h2>
          {publico.diferencial.map((p) => (
            <p key={p} className="corrido">
              {p}
            </p>
          ))}
        </div>
      </Secao>
    </>
  );
}
