import { publico } from '../content.js';
import { Link } from '../router.jsx';
import { Title } from './ui.jsx';

// Lista enxuta e centralizada. Cada segmento leva ao contato com a opção já marcada.
export default function Segmentos() {
  return (
    <div className="segmentos">
      <Title as="h2" text={publico.segmentosTitulo} className="title-m" />
      <ul className="entra">
        {publico.segmentos.map((s) => (
          <li key={s.nome}>
            <Link to="contato" query={`?segmento=${encodeURIComponent(s.segmento)}`}>
              {s.nome}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
