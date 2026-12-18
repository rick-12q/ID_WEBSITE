// Peças comuns de vídeos e roteiros: selo de status, player do Drive, aprovação, comentários, versões e notas internas.
import { CheckCircle2, Clock3, Lock, MessageSquare, Play, Send, Wrench, XCircle } from 'lucide-react';
import { useState } from 'react';
import { api } from '../api.js';
import { AreaTexto, Aviso, Botao, Selo, dataHora } from '../ui.jsx';

export const STATUS = {
  pendente: { rotulo: 'Aguardando aprovação', curto: 'Pendente', tom: 'pendente', icone: Clock3 },
  ajustes: { rotulo: 'Ajustes solicitados', curto: 'Ajustes', tom: 'alerta', icone: XCircle },
  aprovado: { rotulo: 'Aprovado', curto: 'Aprovado', tom: 'ok', icone: CheckCircle2 },
};

// Cor + ícone + texto (nunca só a cor).
export function SeloStatus({ status, curto = false }) {
  const s = STATUS[status] || STATUS.pendente;
  return <Selo tom={s.tom} icone={s.icone}>{curto ? s.curto : s.rotulo}</Selo>;
}

// O vídeo só carrega depois do clique: até lá, nada é pedido ao Google (privacidade e consumo).
export function PlayerDrive({ fileId, titulo }) {
  const [ativo, setAtivo] = useState(false);
  if (!fileId) return <div className="player vazio-player">Vídeo ainda não anexado.</div>;
  if (!ativo) {
    return (
      <button type="button" className="player player-capa" onClick={() => setAtivo(true)}>
        <Play size={40} aria-hidden="true" />
        <span>Carregar vídeo do Google Drive</span>
        <small>Ao carregar, o Google recebe seu endereço IP (conteúdo de terceiro).</small>
      </button>
    );
  }
  return (
    <iframe
      className="player"
      title={`Vídeo: ${titulo}`}
      src={`https://drive.google.com/file/d/${encodeURIComponent(fileId)}/preview`}
      allow="autoplay; fullscreen"
      allowFullScreen
      referrerPolicy="no-referrer"
      sandbox="allow-scripts allow-same-origin allow-presentation"
    />
  );
}

export function PainelAvaliacao({ tipo, item, aoMudar }) {
  const [modo, setModo] = useState(null);
  const [comentario, setComentario] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  if (item.status !== 'pendente') {
    return (
      <div className="avaliacao-feita">
        <SeloStatus status={item.status} />
        <span>Versão {item.versao}. Uma nova versão da equipe volta a pedir sua aprovação.</span>
      </div>
    );
  }
  async function enviar(decisao) {
    setErro('');
    setEnviando(true);
    try {
      await api(`${tipo === 'conteudo' ? 'conteudos' : 'roteiros'}/${item.id}/avaliar`, { metodo: 'POST', corpo: { decisao, comentario } });
      setModo(null);
      setComentario('');
      aoMudar();
    } catch (f) {
      setErro(f.message);
    } finally {
      setEnviando(false);
    }
  }
  return (
    <div className="avaliacao">
      {modo === 'ajustes' ? (
        <>
          <AreaTexto rotulo="O que precisa mudar? *" autoFocus maxLength={5000} value={comentario} onChange={(e) => setComentario(e.target.value)} />
          <div className="linha-botoes">
            <Botao variante="contorno" onClick={() => setModo(null)}>Voltar</Botao>
            <Botao variante="perigo" icone={Wrench} carregando={enviando} disabled={comentario.trim().length < 3} onClick={() => enviar('ajustes')}>Enviar pedido de ajuste</Botao>
          </div>
        </>
      ) : (
        <div className="linha-botoes">
          <Botao icone={CheckCircle2} className="botao-aprovar" carregando={enviando} onClick={() => enviar('aprovado')}>Aprovar</Botao>
          <Botao variante="contorno" icone={Wrench} onClick={() => setModo('ajustes')}>Solicitar ajustes</Botao>
        </div>
      )}
      <Aviso>{erro}</Aviso>
    </div>
  );
}

export function Comentarios({ tipo, id, comentarios, aoMudar }) {
  const [texto, setTexto] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  async function enviar(e) {
    e.preventDefault();
    setErro('');
    setEnviando(true);
    try {
      await api(`${tipo === 'conteudo' ? 'conteudos' : 'roteiros'}/${id}/comentarios`, { metodo: 'POST', corpo: { texto } });
      setTexto('');
      aoMudar();
    } catch (f) {
      setErro(f.message);
    } finally {
      setEnviando(false);
    }
  }
  return (
    <section className="comentarios">
      <h3 className="bloco-titulo"><MessageSquare size={16} aria-hidden="true" /> Comentários</h3>
      {!comentarios.length && <p className="mudo">Nenhum comentário ainda.</p>}
      <ul>
        {comentarios.map((c) => (
          <li key={c.id} className={c.da_equipe ? 'da-equipe' : ''}>
            <span className="comentario-autor">{c.autor} · {dataHora(c.criado_em)}</span>
            <p className="texto-livre">{c.texto}</p>
          </li>
        ))}
      </ul>
      <form onSubmit={enviar} className="form-comentario">
        <AreaTexto rotulo="Novo comentário" maxLength={5000} value={texto} onChange={(e) => setTexto(e.target.value)} />
        <Botao type="submit" variante="contorno" icone={Send} carregando={enviando} disabled={!texto.trim()}>Comentar</Botao>
      </form>
      <Aviso>{erro}</Aviso>
    </section>
  );
}

export function NotasInternas({ tipo, id, notas, aoMudar }) {
  const [texto, setTexto] = useState('');
  const [erro, setErro] = useState('');
  async function enviar(e) {
    e.preventDefault();
    setErro('');
    try {
      await api(`${tipo === 'conteudo' ? 'conteudos' : 'roteiros'}/${id}/notas`, { metodo: 'POST', corpo: { texto } });
      setTexto('');
      aoMudar();
    } catch (f) {
      setErro(f.message);
    }
  }
  return (
    <section className="notas-internas">
      <h3 className="bloco-titulo"><Lock size={16} aria-hidden="true" /> Notas internas <small>(o cliente não vê)</small></h3>
      <ul>
        {notas.map((n) => (
          <li key={n.id}>
            <span className="comentario-autor">{n.autor} · {dataHora(n.criado_em)}</span>
            <p className="texto-livre">{n.texto}</p>
          </li>
        ))}
      </ul>
      <form onSubmit={enviar} className="form-comentario">
        <AreaTexto rotulo="Nova nota interna" maxLength={5000} value={texto} onChange={(e) => setTexto(e.target.value)} />
        <Botao type="submit" variante="contorno" disabled={!texto.trim()}>Salvar nota</Botao>
      </form>
      <Aviso>{erro}</Aviso>
    </section>
  );
}

export function Historico({ versoes, avaliacoes }) {
  if (!versoes.length && !avaliacoes.length) return null;
  return (
    <details className="historico-item">
      <summary>Histórico de versões e decisões</summary>
      <ul className="linha-tempo">
        {avaliacoes.map((a) => (
          <li key={a.id}>
            <strong>Versão {a.versao}: {a.decisao === 'aprovado' ? 'aprovada' : 'ajustes solicitados'}</strong>
            <span>{dataHora(a.criado_em)}{a.comentario ? ` · “${a.comentario.slice(0, 140)}”` : ''}</span>
          </li>
        ))}
        {versoes.map((v) => (
          <li key={v.id}>
            <strong>Versão {v.versao} substituída</strong>
            <span>{dataHora(v.criado_em)} · status na época: {STATUS[v.status_final]?.curto}</span>
          </li>
        ))}
      </ul>
    </details>
  );
}
