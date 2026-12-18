// Páginas do cliente. Os dados vêm sempre da sessão (o servidor ignora qualquer outro id).
import { useSessao } from '../../App.jsx';
import Cronograma from '../../modulos/Cronograma.jsx';
import Estrategias from '../../modulos/Estrategias.jsx';
import Conteudo from '../../modulos/Conteudo.jsx';
import Metricas from '../../modulos/Metricas.jsx';
import Roteiros from '../../modulos/Roteiros.jsx';
import { Rotulo, Titulo, useApi } from '../../ui.jsx';

function Pagina({ rotulo, titulo, texto, children }) {
  return (
    <div className="pagina">
      <header className="pagina-topo">
        <Rotulo>{rotulo}</Rotulo>
        <Titulo texto={titulo} />
        {texto && <p className="pagina-texto">{texto}</p>}
      </header>
      {children}
    </div>
  );
}

export function CronogramaCliente() {
  const { sessao } = useSessao();
  return (
    <Pagina rotulo="Cronograma" titulo="Sua *agenda* com a ID." texto="Gravações, reuniões, entregas e publicações. Em quadro ou calendário.">
      <Cronograma clienteId={sessao.cliente_id} admin={false} />
    </Pagina>
  );
}

export function EstrategiasCliente() {
  const { sessao } = useSessao();
  const empresa = useApi('cliente/empresa');
  return (
    <Pagina rotulo="Estratégias" titulo="A estratégia da sua *marca*." texto="Os documentos que a ID preparou para você.">
      <Estrategias clienteId={sessao.cliente_id} cliente={empresa.dados?.empresa} admin={false} />
    </Pagina>
  );
}

export function ConteudoCliente() {
  const { sessao } = useSessao();
  const empresa = useApi('cliente/empresa');
  return (
    <Pagina rotulo="Conteúdo mensal" titulo="Seus posts do *mês*." texto="Assista, leia a legenda e aprove ou peça ajustes.">
      <Conteudo clienteId={sessao.cliente_id} cliente={empresa.dados?.empresa} admin={false} />
    </Pagina>
  );
}

export function RoteirosCliente() {
  const { sessao } = useSessao();
  return (
    <Pagina rotulo="Roteiros" titulo="Roteiros para *aprovar*." texto="Leia, comente e aprove. Cada nova versão volta para você.">
      <Roteiros clienteId={sessao.cliente_id} admin={false} />
    </Pagina>
  );
}

export function MetricasCliente() {
  const { sessao } = useSessao();
  return (
    <Pagina rotulo="Métricas" titulo="Como seu Instagram *evoluiu*." texto="Números lançados pela equipe ID a cada mês.">
      <Metricas clienteId={sessao.cliente_id} admin={false} />
    </Pagina>
  );
}
