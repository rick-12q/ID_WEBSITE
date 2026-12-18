// Módulos que aparecem como abas na ficha de cada cliente (mesmos componentes das páginas da equipe).
import Cronograma from '../../modulos/Cronograma.jsx';
import Estrategias from '../../modulos/Estrategias.jsx';

export const MODULOS_DO_CLIENTE = [
  { id: 'cronograma', rotulo: 'Cronograma', Componente: ({ cliente }) => <Cronograma clienteId={cliente.id} admin /> },
  { id: 'estrategias', rotulo: 'Estratégias', Componente: ({ cliente }) => <Estrategias clienteId={cliente.id} cliente={cliente} admin /> },
];
