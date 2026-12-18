// Módulos que aparecem como abas na ficha de cada cliente (mesmos componentes das páginas da equipe).
import Cronograma from '../../modulos/Cronograma.jsx';
import Estrategias from '../../modulos/Estrategias.jsx';
import Conteudo from '../../modulos/Conteudo.jsx';
import Metricas from '../../modulos/Metricas.jsx';
import Roteiros from '../../modulos/Roteiros.jsx';

export const MODULOS_DO_CLIENTE = [
  { id: 'cronograma', rotulo: 'Cronograma', Componente: ({ cliente }) => <Cronograma clienteId={cliente.id} admin /> },
  { id: 'estrategias', rotulo: 'Estratégias', Componente: ({ cliente }) => <Estrategias clienteId={cliente.id} cliente={cliente} admin /> },
  { id: 'conteudo', rotulo: 'Conteúdo', Componente: ({ cliente }) => <Conteudo clienteId={cliente.id} cliente={cliente} admin /> },
  { id: 'roteiros', rotulo: 'Roteiros', Componente: ({ cliente }) => <Roteiros clienteId={cliente.id} admin /> },
  { id: 'metricas', rotulo: 'Métricas', Componente: ({ cliente }) => <Metricas clienteId={cliente.id} admin /> },
];
