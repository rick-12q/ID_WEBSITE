// Roteiros: lista, leitura, aprovação/ajustes, comentários, versões e notas internas.
import { Download, FileDown, FileText, FileUp, Pencil, Plus, ScrollText, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { ACEITOS_ROTEIRO, MAX_ROTEIRO, baixar, extensao, lerTexto, nomeDeArquivo, pdfDoRoteiro } from '../arquivos.js';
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
          <div className="linha-botoes downloads">
            <BaixarPdf roteiro={r} />
            {r.tem_arquivo && (
              <a className="botao botao-contorno" href={`/api/roteiros/${r.id}/arquivo`} download>
                <Download size={18} aria-hidden="true" />
                <span>Arquivo enviado{r.arquivo_nome ? ` (${extensao(r.arquivo_nome).toUpperCase()})` : ''}</span>
              </a>
            )}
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

function BaixarPdf({ roteiro }) {
  const [gerando, setGerando] = useState(false);
  const [erro, setErro] = useState('');
  async function gerar() {
    setErro('');
    setGerando(true);
    try {
      baixar(await pdfDoRoteiro(roteiro), `${nomeDeArquivo(roteiro.titulo)}-v${roteiro.versao}.pdf`);
    } catch {
      setErro('Não foi possível gerar o PDF. Tente de novo.');
    } finally {
      setGerando(false);
    }
  }
  return (
    <>
      <Botao variante="contorno" icone={FileDown} carregando={gerando} onClick={gerar}>Baixar PDF</Botao>
      {erro && <Aviso>{erro}</Aviso>}
    </>
  );
}

// Importar um roteiro pronto: o texto é lido aqui no navegador e entra no campo para revisão.
function ImportarArquivo({ aoLer, arquivo, existente, aoRemoverExistente }) {
  const [lendo, setLendo] = useState(false);
  const [erro, setErro] = useState('');
  const [arrastando, setArrastando] = useState(false);
  async function usar(a) {
    if (!a) return;
    setErro('');
    if (a.size > MAX_ROTEIRO) return setErro('O arquivo pode ter no máximo 10 MB.');
    if (!['pdf', 'docx', 'txt', 'md'].includes(extensao(a.name))) return setErro('Use PDF, DOCX, TXT ou MD.');
    setLendo(true);
    try {
      aoLer(a, await lerTexto(a));
    } catch (f) {
      setErro(f.message || 'Não consegui ler este arquivo.');
    } finally {
      setLendo(false);
    }
  }
  return (
    <div className="importar">
      <label
        className={`zona-arquivo ${arrastando ? 'arrastando' : ''} ${lendo ? 'lendo' : ''}`}
        onDragOver={(e) => {
          e.preventDefault();
          setArrastando(true);
        }}
        onDragLeave={() => setArrastando(false)}
        onDrop={(e) => {
          e.preventDefault();
          setArrastando(false);
          usar(e.dataTransfer.files?.[0]);
        }}
      >
        <input type="file" accept={ACEITOS_ROTEIRO} onChange={(e) => { usar(e.target.files?.[0]); e.target.value = ''; }} />
        <FileUp size={20} aria-hidden="true" />
        <span>
          <b>{lendo ? 'Lendo o arquivo…' : arquivo ? arquivo.name : 'Importar de um arquivo'}</b>
          <small>{arquivo ? 'Texto importado abaixo. O arquivo fica guardado para download.' : 'PDF, DOCX, TXT ou MD, até 10 MB. Arraste aqui ou clique.'}</small>
        </span>
      </label>
      {existente && !arquivo && (
        <p className="arquivo-atual">
          <FileText size={15} aria-hidden="true" /> {existente}
          <button type="button" className="botao-icone" aria-label="Remover arquivo guardado" onClick={aoRemoverExistente}><X size={15} /></button>
        </p>
      )}
      <Aviso>{erro}</Aviso>
    </div>
  );
}

function FormRoteiro({ clienteId, item, aoFechar, aoSalvar }) {
  const novo = !item.id;
  const [f, setF] = useState({ titulo: item.titulo || '', objetivo: item.objetivo || '', texto: item.texto || '', data_prevista: item.data_prevista || '' });
  const [arquivo, setArquivo] = useState(null);
  const [removerArquivo, setRemoverArquivo] = useState(false);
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
      const r = novo ? await api('roteiros', { metodo: 'POST', corpo: { ...f, cliente_id: clienteId } }) : await api(`roteiros/${item.id}`, { metodo: 'POST', corpo: f });
      const id = r?.item?.id || item.id;
      if (arquivo) {
        await api(`roteiros/${id}/arquivo`, { metodo: 'POST', arquivo, cabecalhos: { 'x-nome-arquivo': encodeURIComponent(arquivo.name) } });
      } else if (removerArquivo) {
        await api(`roteiros/${id}/arquivo/remover`, { metodo: 'POST' });
      }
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
        <ImportarArquivo
          arquivo={arquivo}
          existente={!removerArquivo && item.tem_arquivo ? item.arquivo_nome || 'Arquivo guardado' : null}
          aoRemoverExistente={() => setRemoverArquivo(true)}
          aoLer={(a, texto) => {
            setArquivo(a);
            setF((atual) => ({ ...atual, texto: texto.slice(0, 50000), titulo: atual.titulo || a.name.replace(/\.[^.]+$/, '').slice(0, 200) }));
          }}
        />
        {f.texto.length >= 50000 && <Aviso tipo="info">O texto passou de 50.000 caracteres e foi cortado no limite. O arquivo completo continua guardado para download.</Aviso>}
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
