// Conteúdo mensal: grade no estilo Instagram, um post por card, vídeo do Google Drive.
import { ImagePlus, LayoutGrid, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { api, qs } from '../api.js';
import { AreaTexto, Aviso, Botao, Campo, Carregando, Confirmar, ErroCarga, Modal, Seletor, Vazio, dataCurta, dataLonga, hojeISO, useApi } from '../ui.jsx';
import { Comentarios, Historico, NotasInternas, PainelAvaliacao, SeloStatus } from './Aprovacao.jsx';
import { CapaPost, EditorCapa, MidiaDrive } from './Capa.jsx';
import { NavegadorMes } from './Cronograma.jsx';

const FORMATOS = [
  { valor: 'reels', rotulo: 'Reels' },
  { valor: 'carrossel', rotulo: 'Carrossel' },
  { valor: 'estatico', rotulo: 'Post estático' },
  { valor: 'stories', rotulo: 'Stories' },
  { valor: 'outro', rotulo: 'Outro' },
];
const rotuloFormato = (f) => FORMATOS.find((x) => x.valor === f)?.rotulo || f;

export default function Conteudo({ clienteId, admin, cliente }) {
  const [mes, setMes] = useState(hojeISO().slice(0, 7));
  const [aberto, setAberto] = useState(null);
  const [editando, setEditando] = useState(null);
  const [capa, setCapa] = useState(null);
  const { dados, erro, carregando, recarregar } = useApi(`conteudos${qs({ cliente: admin ? clienteId : undefined, mes })}`);
  const itens = dados?.itens || [];
  const contagem = (s) => itens.filter((i) => i.status === s).length;
  const estilo = cliente?.cor_primaria ? { '--cor-cliente': cliente.cor_primaria } : undefined;

  return (
    <div className="modulo" style={estilo}>
      <div className="barra-modulo">
        <NavegadorMes mes={mes} aoMudar={setMes} />
        {itens.length > 0 && (
          <span className="resumo-status">
            {contagem('aprovado')} aprovado(s) · {contagem('ajustes')} com ajustes · {contagem('pendente')} pendente(s)
          </span>
        )}
        {admin && <Botao icone={Plus} onClick={() => setEditando({ mes })}>Novo post</Botao>}
      </div>
      {erro && <ErroCarga erro={erro} aoTentar={recarregar} />}
      {carregando && !dados && <Carregando texto="Carregando conteúdos…" />}
      {dados && !itens.length && (
        <Vazio icone={LayoutGrid} titulo="Nenhum post neste mês." texto={admin ? 'Cadastre os posts do mês com o link do vídeo no Drive.' : 'Quando a ID enviar os conteúdos do mês, eles aparecem aqui para você aprovar.'} />
      )}
      <div className="grade-posts">
        {itens.map((i, n) => (
          <button key={i.id} type="button" className={`post st-${i.status}`} style={{ '--n': Math.min(n, 12) }} onClick={() => setAberto(i.id)}>
            <span className="post-capa" aria-hidden="true">
              <CapaPost item={i} />
              <span className="post-formato">{rotuloFormato(i.formato)}</span>
            </span>
            <span className="post-info">
              <span className="post-data">{i.data_prevista ? dataCurta(i.data_prevista) : 'Sem data'}</span>
              <span className="post-titulo">{i.titulo}</span>
              <SeloStatus status={i.status} curto />
            </span>
          </button>
        ))}
      </div>
      {aberto && (
        <DetalhePost
          id={aberto}
          admin={admin}
          aoFechar={() => setAberto(null)}
          aoMudar={recarregar}
          aoEditar={(item) => {
            setAberto(null);
            setEditando(item);
          }}
          aoEditarCapa={(item) => setCapa(item)}
        />
      )}
      {capa && (
        <EditorCapa
          item={capa}
          aoFechar={() => setCapa(null)}
          aoSalvar={() => {
            setCapa(null);
            setAberto(null);
            recarregar();
          }}
        />
      )}
      {editando && (
        <FormPost
          clienteId={clienteId}
          item={editando}
          aoFechar={() => setEditando(null)}
          aoSalvar={() => {
            setEditando(null);
            recarregar();
          }}
        />
      )}
    </div>
  );
}

function DetalhePost({ id, admin, aoFechar, aoMudar, aoEditar, aoEditarCapa }) {
  const { dados, erro, carregando, recarregar } = useApi(`conteudos/${id}`);
  const mudar = () => {
    recarregar();
    aoMudar();
  };
  const i = dados?.item;
  return (
    <Modal titulo={i ? i.titulo : 'Post'} aoFechar={aoFechar} largo>
      {erro && <Aviso>{erro.message}</Aviso>}
      {carregando && !dados && <Carregando />}
      {i && (
        <div className="detalhe-post">
          <div className="detalhe-cabeca">
            <SeloStatus status={i.status} />
            <span className="mudo">{rotuloFormato(i.formato)} · versão {i.versao}{i.data_prevista ? ` · publicação em ${dataLonga(i.data_prevista)}` : ''}</span>
            {admin && (
              <span className="detalhe-acoes">
                <Botao variante="contorno" icone={ImagePlus} onClick={() => aoEditarCapa(i)}>Capa</Botao>
                <Botao variante="contorno" icone={Pencil} onClick={() => aoEditar(i)}>Editar</Botao>
              </span>
            )}
          </div>
          <MidiaDrive item={i} />
          {i.legenda && (
            <section>
              <h3 className="bloco-titulo">Legenda</h3>
              <p className="texto-livre legenda">{i.legenda}</p>
            </section>
          )}
          {!admin && <PainelAvaliacao tipo="conteudo" item={i} aoMudar={mudar} />}
          <Comentarios tipo="conteudo" id={i.id} comentarios={dados.comentarios} aoMudar={mudar} />
          {admin && <NotasInternas tipo="conteudo" id={i.id} notas={dados.notas} aoMudar={mudar} />}
          <Historico versoes={dados.versoes} avaliacoes={dados.avaliacoes} />
        </div>
      )}
    </Modal>
  );
}

function FormPost({ clienteId, item, aoFechar, aoSalvar }) {
  const novo = !item.id;
  const [f, setF] = useState({
    titulo: item.titulo || '',
    mes: (item.mes || hojeISO()).slice(0, 7),
    data_prevista: item.data_prevista || '',
    formato: item.formato || 'reels',
    legenda: item.legenda || '',
    link_drive: item.link_drive || '',
  });
  const [erro, setErro] = useState(null);
  const [aviso, setAviso] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [excluir, setExcluir] = useState(false);
  const campo = (k) => ({ value: f[k], onChange: (e) => setF({ ...f, [k]: e.target.value }) });
  const erroDe = (k) => (erro?.dados?.campo === k ? erro.message : undefined);

  async function salvar(e) {
    e.preventDefault();
    if (aviso) return aoSalvar(); // segundo clique depois do aviso do Drive: só fecha
    setErro(null);
    setEnviando(true);
    try {
      const r = novo ? await api('conteudos', { metodo: 'POST', corpo: { ...f, cliente_id: clienteId } }) : await api(`conteudos/${item.id}`, { metodo: 'POST', corpo: f });
      if (r?.aviso) {
        setAviso(r.aviso);
        return;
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
      <Confirmar
        titulo="Excluir *post*?"
        texto="O post, os comentários e as decisões dele deixam de aparecer. O registro da exclusão fica no histórico."
        rotuloConfirmar="Excluir"
        perigo
        aoConfirmar={async () => {
          await api(`conteudos/${item.id}/excluir`, { metodo: 'POST' });
          aoSalvar();
        }}
        aoFechar={() => setExcluir(false)}
      />
    );
  }
  return (
    <Modal titulo={novo ? 'Novo *post*.' : 'Editar *post*.'} texto={novo ? undefined : 'Mudar título, legenda ou vídeo cria uma nova versão e volta o status para “aguardando aprovação”.'} aoFechar={aoFechar} largo>
      <form className="form" onSubmit={salvar} noValidate>
        <Campo rotulo="Título *" maxLength={200} erro={erroDe('titulo')} {...campo('titulo')} />
        <div className="form-grade">
          <Campo rotulo="Mês *" tipo="month" erro={erroDe('mes')} {...campo('mes')} />
          <Campo rotulo="Data de publicação" tipo="date" erro={erroDe('data_prevista')} {...campo('data_prevista')} />
          <Seletor rotulo="Formato" opcoes={FORMATOS} {...campo('formato')} />
        </div>
        <Campo rotulo="Link no Google Drive" placeholder="https://drive.google.com/file/d/…/view" erro={erroDe('link_drive')} {...campo('link_drive')} />
        <p className="dica">Vídeo, imagem, pasta (carrossel) ou documento. No Drive: Compartilhar → “Qualquer pessoa com o link” → Leitor.</p>
        <AreaTexto rotulo="Legenda" maxLength={2200} contador erro={erroDe('legenda')} {...campo('legenda')} />
        {erro && !erro.dados?.campo && <Aviso>{erro.message}</Aviso>}
        {aviso && <Aviso tipo="info">{aviso}</Aviso>}
        <div className="modal-acoes">
          {!novo && <Botao type="button" variante="contorno" icone={Trash2} onClick={() => setExcluir(true)}>Excluir</Botao>}
          <span className="espaco" />
          <Botao type="button" variante="contorno" onClick={aoFechar}>Cancelar</Botao>
          <Botao type="submit" carregando={enviando}>{aviso ? 'Entendi' : novo ? 'Criar' : 'Salvar'}</Botao>
        </div>
      </form>
    </Modal>
  );
}
