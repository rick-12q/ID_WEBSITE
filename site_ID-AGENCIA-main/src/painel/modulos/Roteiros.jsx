// Roteiros: lista, leitura, aprovação/ajustes, comentários, versões e notas internas.
import { Pencil, Plus, ScrollText, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { api, qs } from '../api.js';
import { AreaTexto, Aviso, Botao, Campo, Carregando, Confirmar, ErroCarga, Modal, Vazio, dataHora, dataLonga, useApi } from '../ui.jsx';
import { Comentarios, Historico, NotasInternas, PainelAvaliacao, SeloStatus } from './Aprovacao.jsx';

const FILTROS = [
  { id: '', rotulo: 'Todos' },
  { id: 'pendente', rotulo: 'Pendentes' },
  { id: 'ajustes', rotulo: 'Com ajustes' },
  { id: 'aprovado', rotulo: 'Aprovados' },
];

export default function Roteiros({ clienteId, admin }) {
  const [status, setStatus] = useState('');
  const [aberto, setAberto] = useState(null);
  const [editando, setEditando] = useState(null);
  const { dados, erro, carregando, recarregar } = useApi(`roteiros${qs({ cliente: admin ? clienteId : undefined, status })}`);
  const itens = dados?.itens || [];
  return (
    <div className="modulo">
      <div className="barra-modulo">
        <div className="pilulas" role="group" aria-label="Filtrar roteiros">
          {FILTROS.map((f) => (
            <button key={f.id} type="button" className="pilula" aria-pressed={status === f.id} onClick={() => setStatus(f.id)}>{f.rotulo}</button>
          ))}
        </div>
        {admin && <Botao icone={Plus} onClick={() => setEditando({})}>Novo roteiro</Botao>}
      </div>
      {erro && <ErroCarga erro={erro} aoTentar={recarregar} />}
      {carregando && !dados && <Carregando />}
      {dados && !itens.length && <Vazio icone={ScrollText} titulo="Nenhum roteiro aqui." texto={admin ? 'Crie o primeiro roteiro para este cliente.' : 'Quando a ID enviar roteiros, eles aparecem aqui para você aprovar.'} />}
      <ul className="lista-roteiros">
        {itens.map((r) => (
          <li key={r.id}>
            <button type="button" className="item-roteiro" onClick={() => setAberto(r.id)}>
              <span className="item-roteiro-titulo">{r.titulo}</span>
              <span className="mudo">versão {r.versao} · atualizado {dataHora(r.atualizado_em)}{r.data_prevista ? ` · previsto para ${dataLonga(r.data_prevista)}` : ''}</span>
              <SeloStatus status={r.status} curto />
            </button>
          </li>
        ))}
      </ul>
      {aberto && (
        <DetalheRoteiro
          id={aberto}
          admin={admin}
          aoFechar={() => setAberto(null)}
          aoMudar={recarregar}
          aoEditar={(r) => {
            setAberto(null);
            setEditando(r);
          }}
        />
      )}
      {editando && <FormRoteiro clienteId={clienteId} item={editando} aoFechar={() => setEditando(null)} aoSalvar={() => { setEditando(null); recarregar(); }} />}
    </div>
  );
}

function DetalheRoteiro({ id, admin, aoFechar, aoMudar, aoEditar }) {
  const { dados, erro, carregando, recarregar } = useApi(`roteiros/${id}`);
  const mudar = () => {
    recarregar();
    aoMudar();
  };
  const r = dados?.item;
  return (
    <Modal titulo={r ? r.titulo : 'Roteiro'} aoFechar={aoFechar} largo>
      {erro && <Aviso>{erro.message}</Aviso>}
      {carregando && !dados && <Carregando />}
      {r && (
        <div className="detalhe-post">
          <div className="detalhe-cabeca">
            <SeloStatus status={r.status} />
            <span className="mudo">versão {r.versao}</span>
            {admin && <Botao variante="contorno" icone={Pencil} onClick={() => aoEditar(r)}>Editar</Botao>}
          </div>
          {r.objetivo && (
            <section>
              <h3 className="bloco-titulo">Objetivo</h3>
              <p className="texto-livre">{r.objetivo}</p>
            </section>
          )}
          <section>
            <h3 className="bloco-titulo">Roteiro</h3>
            <div className="texto-livre texto-roteiro">{r.texto}</div>
          </section>
          {!admin && <PainelAvaliacao tipo="roteiro" item={r} aoMudar={mudar} />}
          <Comentarios tipo="roteiro" id={r.id} comentarios={dados.comentarios} aoMudar={mudar} />
          {admin && <NotasInternas tipo="roteiro" id={r.id} notas={dados.notas} aoMudar={mudar} />}
          <Historico versoes={dados.versoes} avaliacoes={dados.avaliacoes} />
        </div>
      )}
    </Modal>
  );
}

function FormRoteiro({ clienteId, item, aoFechar, aoSalvar }) {
  const novo = !item.id;
  const [f, setF] = useState({ titulo: item.titulo || '', objetivo: item.objetivo || '', texto: item.texto || '', data_prevista: item.data_prevista || '' });
  const [erro, setErro] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [excluir, setExcluir] = useState(false);
  const campo = (k) => ({ value: f[k], onChange: (e) => setF({ ...f, [k]: e.target.value }) });
  const erroDe = (k) => (erro?.dados?.campo === k ? erro.message : undefined);
  async function salvar(e) {
    e.preventDefault();
    setErro(null);
    setEnviando(true);
    try {
      if (novo) await api('roteiros', { metodo: 'POST', corpo: { ...f, cliente_id: clienteId } });
      else await api(`roteiros/${item.id}`, { metodo: 'POST', corpo: f });
      aoSalvar();
    } catch (falha) {
      setErro(falha);
    } finally {
      setEnviando(false);
    }
  }
  if (excluir) {
    return (
      <Confirmar titulo="Excluir *roteiro*?" texto="O roteiro e os comentários dele deixam de aparecer." rotuloConfirmar="Excluir" perigo
        aoConfirmar={async () => { await api(`roteiros/${item.id}/excluir`, { metodo: 'POST' }); aoSalvar(); }}
        aoFechar={() => setExcluir(false)} />
    );
  }
  return (
    <Modal titulo={novo ? 'Novo *roteiro*.' : 'Editar *roteiro*.'} texto={novo ? undefined : 'Alterar o texto cria uma nova versão e pede nova aprovação.'} aoFechar={aoFechar} largo>
      <form className="form" onSubmit={salvar} noValidate>
        <Campo rotulo="Título *" maxLength={200} erro={erroDe('titulo')} {...campo('titulo')} />
        <Campo rotulo="Data prevista" tipo="date" erro={erroDe('data_prevista')} {...campo('data_prevista')} />
        <AreaTexto rotulo="Objetivo" maxLength={2000} erro={erroDe('objetivo')} {...campo('objetivo')} />
        <AreaTexto rotulo="Roteiro *" className="area-roteiro" maxLength={50000} contador erro={erroDe('texto')} {...campo('texto')} />
        {erro && !erro.dados?.campo && <Aviso>{erro.message}</Aviso>}
        <div className="modal-acoes">
          {!novo && <Botao type="button" variante="contorno" icone={Trash2} onClick={() => setExcluir(true)}>Excluir</Botao>}
          <span className="espaco" />
          <Botao type="button" variante="contorno" onClick={aoFechar}>Cancelar</Botao>
          <Botao type="submit" carregando={enviando}>{novo ? 'Criar' : 'Salvar'}</Botao>
        </div>
      </form>
    </Modal>
  );
}
