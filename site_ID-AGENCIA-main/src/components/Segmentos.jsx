import { publico } from '../content.js';
import { Link } from '../router.jsx';
import { Icon, Title } from './ui.jsx';

const descricoes = {
  Médicos: 'Saúde, confiança e autoridade para sua prática.',
  Escolas: 'Educação, comunidade e relacionamento com famílias.',
  'Negócios de arquitetura': 'Projetos, portfólio e presença de marca.',
  Lojas: 'Produtos, experiência e desejo de compra.',
  'Marcas próprias': 'Posicionamento e identidade para crescer.',
};

export default function Segmentos() {
  return (
    <div className="segmentos">
      <div className="segmentos-cabecalho">
        <Title as="h2" text={publico.segmentosTitulo} className="title-m" />
        <p>Escolha o que mais parece com o seu negócio. A conversa já começa pelo contexto certo.</p>
      </div>
      <ul className="segmentos-grade entra">
        {publico.segmentos.map((s, i) => (
          <li key={s.nome}>
            <Link to="contato" query={`?segmento=${encodeURIComponent(s.segmento)}`}>
              <span className="segmento-numero">0{i + 1}</span>
              <span className="segmento-conteudo">
                <strong>{s.nome}</strong>
                <small>{descricoes[s.nome] || 'Vamos entender o momento do seu negócio.'}</small>
              </span>
              <span className="segmento-seta"><Icon name="proximo" size={22} /></span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
