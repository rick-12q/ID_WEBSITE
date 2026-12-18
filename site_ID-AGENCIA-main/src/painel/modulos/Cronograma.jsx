// Cronograma: quadro em colunas (estilo Trello) + calendário mensal.
// Admin cria, edita, move (arrastar ou "Mover para"), conclui e exclui. Cliente só visualiza.
import { CalendarDays, ChevronLeft, ChevronRight, Clock, Columns3, Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { api, qs } from '../api.js';
import { AreaTexto, Aviso, Botao, Campo, Carregando, Confirmar, ErroCarga, Modal, Seletor, Selo, Vazio, dataLonga, hojeISO, nomeDoMes, useApi } from '../ui.jsx';

export const CATEGORIAS = [
  { valor: 'gravacao', rotulo: 'Gravação' },
  { valor: 'reuniao', rotulo: 'Reunião' },
  { valor: 'entrega', rotulo: 'Entrega de conteúdo' },
  { valor: 'publicacao', rotulo: 'Publicação' },
  { valor: 'aprovacao', rotulo: 'Aprovação' },
  { valor: 'revisao', rotulo: 'Revisão' },
  { valor: 'outro', rotulo: 'Outro' },
];
export const COLUNAS = [
  { valor: 'a_fazer', rotulo: 'A fazer' },
  { valor: 'em_andamento', rotulo: 'Em andamento' },
  { valor: 'concluida', rotulo: 'Concluída' },
  { valor: 'cancelada', rotulo: 'Cancelada' },
];
const rotuloCategoria = (c) => CATEGORIAS.find((x) => x.valor === c)?.rotulo || c;
const rotuloStatus = (s) => COLUNAS.find((x) => x.valor === s)?.rotulo || s;

function limitesDoMes(mes) {
  const [a, m] = mes.split('-').map(Number);
  const fim = new Date(Date.UTC(a, m, 0)).getUTCDate();
  return { de: `${mes}-01`, ate: `${mes}-${String(fim).padStart(2, '0')}` };
}
function somarMes(mes, n) {
  const [a, m] = mes.split('-').map(Number);
  const d = new Date(Date.UTC(a, m - 1 + n, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

export function NavegadorMes({ mes, aoMudar }) {
  return (
    <div className="navegador-mes">
      <button type="button" className="botao-icone grande" onClick={() => aoMudar(somarMes(mes, -1))} aria-label="Mês anterior">
        <ChevronLeft size={20} />
      </button>
      <span className="navegador-mes-nome" aria-live="polite">{nomeDoMes(mes)}</span>
      <button type="button" className="botao-icone grande" onClick={() => aoMudar(somarMes(mes, 1))} aria-label="Próximo mês">
        <ChevronRight size={20} />
      </button>
      <button type="button" className="pilula" onClick={() => aoMudar(hojeISO().slice(0, 7))}>Hoje</button>
    </div>
  );
}

export default function Cronograma({ clienteId, admin }) {
  const [mes, setMes] = useState(hojeISO().slice(0, 7));
  const [visao, setVisao] = useState('quadro');
  const [editando, setEditando] = useState(null); // {} = nova; atividade = editar
  const [vendo, setVendo] = useState(null);
  const [erroMover, setErroMover] = useState('');
  const { de, ate } = limitesDoMes(mes);
  const { dados, erro, carregando, recarregar, setDados } = useApi(`atividades${qs({ cliente: admin ? clienteId : undefined, de, ate })}`);
  const atividades = dados?.atividades || [];

  async function mover(atividade, status) {
    if (atividade.status === status) return;
    setErroMover('');
    const anterior = atividades;
    setDados((d) => ({ ...d, atividades: d.atividades.map((a) => (a.id === atividade.id ? { ...a, status } : a)) }));
    try {
      await api(`atividades/${atividade.id}`, { metodo: 'POST', corpo: { status } });
    } catch (f) {
      setDados((d) => ({ ...d, atividades: anterior }));
      setErroMover(f.message);
    }
  }

  const abrir = (a) => (admin ? setEditando(a) : setVendo(a));

  return (
    <div className="modulo">
      <div className="barra-modulo">
        <NavegadorMes mes={mes} aoMudar={setMes} />
        <div className="pilulas" role="group" aria-label="Visualização">
          <button type="button" className="pilula" aria-pressed={visao === 'quadro'} onClick={() => setVisao('quadro')}>
            <Columns3 size={15} aria-hidden="true" /> Quadro
          </button>
          <button type="button" className="pilula" aria-pressed={visao === 'calendario'} onClick={() => setVisao('calendario')}>
            <CalendarDays size={15} aria-hidden="true" /> Calendário
          </button>
        </div>
        {admin && <Botao icone={Plus} onClick={() => setEditando({ data: hojeISO().slice(0, 7) === mes ? hojeISO() : `${mes}-01` })}>Nova atividade</Botao>}
      </div>
      <Aviso>{erroMover}</Aviso>
      {erro && <ErroCarga erro={erro} aoTentar={recarregar} />}
      {carregando && !dados && <Carregando texto="Carregando cronograma…" />}
      {dados && !atividades.length && visao === 'quadro' && (
        <Vazio icone={CalendarDays} titulo="Nada neste mês." texto={admin ? 'Crie a primeira atividade do mês.' : 'Quando a equipe da ID agendar algo, aparece aqui.'} />
      )}
      {dados && (atividades.length > 0 || visao === 'calendario') &&
        (visao === 'quadro' ? (
          <Quadro atividades={atividades} admin={admin} aoAbrir={abrir} aoMover={mover} />
        ) : (
          <Calendario mes={mes} atividades={atividades} admin={admin} aoAbrir={abrir} aoNovo={(data) => setEditando({ data })} />
        ))}

      {editando && (
        <FormAtividade
          clienteId={clienteId}
          atividade={editando}
          aoFechar={() => setEditando(null)}
          aoSalvar={() => {
            setEditando(null);
            recarregar();
          }}
        />
      )}
      {vendo && <DetalheAtividade atividade={vendo} aoFechar={() => setVendo(null)} />}
    </div>
  );
}

// ------------------------------------------------------------------ quadro
function Quadro({ atividades, admin, aoAbrir, aoMover }) {
  const [sobre, setSobre] = useState(null);
  return (
    <div className="quadro">
      {COLUNAS.map((col) => {
        const itens = atividades.filter((a) => a.status === col.valor);
        return (
          <section
            key={col.valor}
            className={`coluna ${sobre === col.valor ? 'sobre' : ''}`}
            aria-label={`${col.rotulo}: ${itens.length}`}
            onDragOver={admin ? (e) => {
              e.preventDefault();
              setSobre(col.valor);
            } : undefined}
            onDragLeave={admin ? () => setSobre(null) : undefined}
            onDrop={admin ? (e) => {
              e.preventDefault();
              setSobre(null);
              const id = e.dataTransfer.getData('text/x-atividade');
              const a = atividades.find((x) => x.id === id);
              if (a) aoMover(a, col.valor);
            } : undefined}
          >
            <header className="coluna-topo">
              <h3>{col.rotulo}</h3>
              <span className="coluna-contagem">{itens.length}</span>
            </header>
            <div className="coluna-itens">
              {itens.map((a) => (
                <article
                  key={a.id}
                  className={`card-atividade cat-${a.categoria}`}
                  draggable={admin}
                  onDragStart={admin ? (e) => {
                    e.dataTransfer.setData('text/x-atividade', a.id);
                    e.dataTransfer.effectAllowed = 'move';
                  } : undefined}
                >
                  <button type="button" className="card-abrir" onClick={() => aoAbrir(a)}>
                    <span className="card-data">
                      {dataLonga(a.data).replace(/ de \d{4}$/, '')}
                      {a.horario && (
                        <>
                          {' · '}
                          <Clock size={12} aria-hidden="true" /> {a.horario.slice(0, 5)}
                        </>
                      )}
                    </span>
                    <span className="card-titulo">{a.titulo}</span>
                    <Selo>{rotuloCategoria(a.categoria)}</Selo>
                  </button>
                  {admin && (
                    <label className="card-mover">
                      <span className="sr">Mover “{a.titulo}” para</span>
                      <select value={a.status} onChange={(e) => aoMover(a, e.target.value)}>
                        {COLUNAS.map((c) => (
                          <option key={c.valor} value={c.valor}>{c.valor === a.status ? `Em: ${c.rotulo}` : `Mover para: ${c.rotulo}`}</option>
                        ))}
                      </select>
                    </label>
                  )}
                </article>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

// ------------------------------------------------------------------ calendário
const DIAS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
function Calendario({ mes, atividades, admin, aoAbrir, aoNovo }) {
  const hoje = hojeISO();
  const celulas = useMemo(() => {
    const [a, m] = mes.split('-').map(Number);
    const primeiro = new Date(Date.UTC(a, m - 1, 1)).getUTCDay();
    const dias = new Date(Date.UTC(a, m, 0)).getUTCDate();
    const lista = Array.from({ length: primeiro }, () => null);
    for (let d = 1; d <= dias; d++) lista.push(`${mes}-${String(d).padStart(2, '0')}`);
    while (lista.length % 7) lista.push(null);
    return lista;
  }, [mes]);
  const porDia = useMemo(() => {
    const m = new Map();
    for (const a of atividades) m.set(a.data, [...(m.get(a.data) || []), a]);
    return m;
  }, [atividades]);

  return (
    <div className="calendario" role="grid" aria-label={`Calendário de ${nomeDoMes(mes)}`}>
      <div className="cal-semana" role="row">
        {DIAS.map((d) => (
          <div key={d} className="cal-dia-nome" role="columnheader">{d}</div>
        ))}
      </div>
      <div className="cal-grade">
        {celulas.map((data, i) => (
          <div key={data || `v${i}`} className={`cal-celula ${!data ? 'vazia' : ''} ${data === hoje ? 'hoje' : ''}`} role="gridcell">
            {data && (
              <>
                <div className="cal-celula-topo">
                  <span className="cal-num">{Number(data.slice(8))}</span>
                  {admin && (
                    <button type="button" className="cal-mais" onClick={() => aoNovo(data)} aria-label={`Nova atividade em ${dataLonga(data)}`}>
                      <Plus size={14} />
                    </button>
                  )}
                </div>
                {(porDia.get(data) || []).map((a) => (
                  <button key={a.id} type="button" className={`cal-item cat-${a.categoria} st-${a.status}`} onClick={() => aoAbrir(a)}>
                    {a.horario && <b>{a.horario.slice(0, 5)}</b>} {a.titulo}
                  </button>
                ))}
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ detalhe (cliente)
function DetalheAtividade({ atividade: a, aoFechar }) {
  return (
    <Modal titulo={a.titulo} aoFechar={aoFechar}>
      <dl className="linha-info">
        <dt>Data</dt>
        <dd>{dataLonga(a.data)}{a.horario ? ` · ${a.horario.slice(0, 5)}` : ''}</dd>
        <dt>Categoria</dt>
        <dd>{rotuloCategoria(a.categoria)}</dd>
        <dt>Status</dt>
        <dd>{rotuloStatus(a.status)}</dd>
        {a.descricao && (
          <>
            <dt>Descrição</dt>
            <dd className="texto-livre">{a.descricao}</dd>
          </>
        )}
        {a.observacoes && (
          <>
            <dt>Observações</dt>
            <dd className="texto-livre">{a.observacoes}</dd>
          </>
        )}
      </dl>
    </Modal>
  );
}

// ------------------------------------------------------------------ formulário (admin)
function FormAtividade({ clienteId, atividade, aoFechar, aoSalvar }) {
  const nova = !atividade.id;
  const [f, setF] = useState({
    titulo: atividade.titulo || '',
    data: atividade.data || '',
    horario: atividade.horario ? atividade.horario.slice(0, 5) : '',
    categoria: atividade.categoria || 'gravacao',
    status: atividade.status || 'a_fazer',
    descricao: atividade.descricao || '',
    observacoes: atividade.observacoes || '',
  });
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
      if (nova) await api('atividades', { metodo: 'POST', corpo: { ...f, cliente_id: clienteId } });
      else await api(`atividades/${atividade.id}`, { metodo: 'POST', corpo: f });
      aoSalvar();
    } catch (falha) {
      setErro(falha);
    } finally {
      setEnviando(false);
    }
  }

  if (excluir) {
    return (
      <Confirmar
        titulo="Excluir *atividade*?"
        texto={`“${atividade.titulo}” sai do cronograma do cliente. O registro da exclusão fica no histórico.`}
        rotuloConfirmar="Excluir"
        perigo
        aoConfirmar={async () => {
          await api(`atividades/${atividade.id}/excluir`, { metodo: 'POST' });
          aoSalvar();
        }}
        aoFechar={() => setExcluir(false)}
      />
    );
  }

  return (
    <Modal titulo={nova ? 'Nova *atividade*.' : 'Editar *atividade*.'} aoFechar={aoFechar} largo>
      <form className="form" onSubmit={salvar} noValidate>
        <Campo rotulo="Título *" maxLength={200} erro={erroDe('titulo')} {...campo('titulo')} />
        <div className="form-grade">
          <Campo rotulo="Data *" tipo="date" erro={erroDe('data')} {...campo('data')} />
          <Campo rotulo="Horário" tipo="time" erro={erroDe('horario')} {...campo('horario')} />
          <Seletor rotulo="Categoria" opcoes={CATEGORIAS} {...campo('categoria')} />
          <Seletor rotulo="Status" opcoes={COLUNAS} {...campo('status')} />
        </div>
        <AreaTexto rotulo="Descrição" maxLength={5000} contador erro={erroDe('descricao')} {...campo('descricao')} />
        <AreaTexto rotulo="Observações" maxLength={5000} dica="O cliente também vê as observações." erro={erroDe('observacoes')} {...campo('observacoes')} />
        {erro && !erro.dados?.campo && <Aviso>{erro.message}</Aviso>}
        <div className="modal-acoes">
          {!nova && <Botao type="button" variante="contorno" icone={Trash2} onClick={() => setExcluir(true)}>Excluir</Botao>}
          <span className="espaco" />
          <Botao type="button" variante="contorno" onClick={aoFechar}>Cancelar</Botao>
          <Botao type="submit" carregando={enviando}>{nova ? 'Criar' : 'Salvar'}</Botao>
        </div>
      </form>
    </Modal>
  );
}
