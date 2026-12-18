// Páginas do cliente. Os dados vêm sempre da sessão (o servidor ignora qualquer outro id).
import { useSessao } from '../../App.jsx';
import Cronograma from '../../modulos/Cronograma.jsx';
import Estrategias from '../../modulos/Estrategias.jsx';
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
