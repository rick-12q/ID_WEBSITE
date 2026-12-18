// Páginas da equipe por módulo. Cada uma reaproveita o módulo usado na ficha do cliente.
import Cronograma from '../../modulos/Cronograma.jsx';
import Estrategias, { PromptsEModelos } from '../../modulos/Estrategias.jsx';
import Conteudo from '../../modulos/Conteudo.jsx';
import Metricas from '../../modulos/Metricas.jsx';
import Roteiros from '../../modulos/Roteiros.jsx';
import PorCliente from './PorCliente.jsx';

export function CronogramasAdmin() {
  return (
    <PorCliente titulo="*Cronogramas*." texto="Gravações, reuniões, entregas e publicações de cada cliente.">
      {(c) => <Cronograma key={c.id} clienteId={c.id} admin />}
    </PorCliente>
  );
}

export function EstrategiasAdmin() {
  return (
    <PorCliente titulo="*Estratégias*." texto="Brandbook e Diagnóstico ID de cada cliente, com prompts prontos para a IA." extra={<PromptsEModelos />}>
      {(c) => <Estrategias key={c.id} clienteId={c.id} cliente={c} admin />}
    </PorCliente>
  );
}

export function ConteudosAdmin() {
  return (
    <PorCliente titulo="Conteúdo *mensal*." texto="Posts do mês com vídeo do Google Drive, legenda e aprovação do cliente.">
      {(c) => <Conteudo key={c.id} clienteId={c.id} cliente={c} admin />}
    </PorCliente>
  );
}

export function RoteirosAdmin() {
  return (
    <PorCliente titulo="*Roteiros*." texto="Roteiros com versões, comentários e notas internas.">
      {(c) => <Roteiros key={c.id} clienteId={c.id} admin />}
    </PorCliente>
  );
}

export function MetricasAdmin() {
  return (
    <PorCliente titulo="*Métricas*." texto="Números do Instagram lançados mês a mês.">
      {(c) => <Metricas key={c.id} clienteId={c.id} admin />}
    </PorCliente>
  );
}
