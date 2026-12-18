// Páginas da equipe que trabalham "por cliente" (cronogramas, estratégias, métricas, conteúdo, roteiros).
// O cliente escolhido fica na URL (?cliente=…).
import { Users } from 'lucide-react';
import { SeletorCliente, useClienteEscolhido } from '../../componentes.jsx';
import { ErroCarga, Rotulo, Titulo, Vazio } from '../../ui.jsx';

export default function PorCliente({ rotulo = 'Equipe ID', titulo, texto, children, extra }) {
  const escolha = useClienteEscolhido();
  return (
    <div className="pagina">
      <header className="pagina-topo">
        <Rotulo>{rotulo}</Rotulo>
        <Titulo texto={titulo} />
        {texto && <p className="pagina-texto">{texto}</p>}
      </header>
      <SeletorCliente escolha={escolha} />
      {escolha.erro && <ErroCarga erro={escolha.erro} aoTentar={escolha.recarregar} />}
      {escolha.cliente ? (
        children(escolha.cliente)
      ) : (
        !escolha.carregando && !escolha.erro && <Vazio icone={Users} titulo="Escolha um cliente." texto={escolha.clientes.length ? 'Selecione acima para ver e editar.' : 'Cadastre um cliente primeiro.'} />
      )}
      {extra}
    </div>
  );
}
