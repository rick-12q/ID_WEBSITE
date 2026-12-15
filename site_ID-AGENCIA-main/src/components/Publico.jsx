import { publico } from '../content.js';
import { Link } from '../router.jsx';
import { Icon, Title } from './ui.jsx';

// Cada segmento leva ao contato com a opção já marcada
export default function Publico() {
  return (
    <div className="publico">
      <div className="publico-topo">
        <Title text={publico.titulo} className="title-m" />
        <p className="entra">{publico.texto}</p>
      </div>
      <ul className="segmentos">
        {publico.segmentos.map((s, i) => (
          <li key={s.nome} style={{ '--i': i }}>
            <Link to="contato" query={`?segmento=${encodeURIComponent(s.segmento)}`} aria-label={`${s.nome}: falar com a ID`}>
              <span>{s.nome}</span>
              <Icon name="estrela" size={28} />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
