// Visão da equipe: vídeos e roteiros por situação, de todos os clientes.
import { Link, useSearchParams } from 'react-router-dom';
import { SeloStatus } from '../../modulos/Aprovacao.jsx';
import { Carregando, ErroCarga, Rotulo, Titulo, Vazio, dataHora, nomeDoMes, useApi } from '../../ui.jsx';

const FILTROS = [['pendente', 'Aguardando cliente'], ['ajustes', 'Ajustes pedidos'], ['aprovado', 'Aprovados']];

export default function Aprovacoes({ tipo }) {
  const [params, setParams] = useSearchParams();
  const status = params.get('status') || 'pendente';
  const { dados, erro, carregando, recarregar } = useApi(`aprovacoes?tipo=${tipo}&status=${status}`);
  const itens = dados?.itens || [];
  return (
    <div className="pagina">
      <header className="pagina-topo">
        <Rotulo>Equipe ID</Rotulo>
        <Titulo texto={tipo === 'conteudo' ? 'Aprovação de *vídeos*.' : 'Aprovação de *roteiros*.'} />
      </header>
      <div className="pilulas barra-filtros" role="group" aria-label="Situação">
        {FILTROS.map(([id, rotulo]) => (
          <button key={id} type="button" className="pilula" aria-pressed={status === id} onClick={() => setParams({ status: id }, { replace: true })}>{rotulo}</button>
        ))}
      </div>
      {erro && <ErroCarga erro={erro} aoTentar={recarregar} />}
      {carregando && !dados && <Carregando />}
      {dados && !itens.length && <Vazio titulo="Nada aqui." texto="Nenhum item nesta situação." />}
      <ul className="lista-roteiros">
        {itens.map((i) => (
          <li key={i.id}>
            <Link className="item-roteiro" to={`/admin/clientes/${i.cliente_id}/${tipo === 'conteudo' ? 'conteudo' : 'roteiros'}`}>
              <span className="item-roteiro-titulo">{i.titulo}</span>
              <span className="mudo">{i.nome_empresa}{i.mes ? ` · ${nomeDoMes(i.mes)}` : ''} · versão {i.versao} · {dataHora(i.atualizado_em)}</span>
              <SeloStatus status={i.status} curto />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
