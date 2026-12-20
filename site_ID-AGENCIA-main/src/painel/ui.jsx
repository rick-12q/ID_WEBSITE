import { CircleAlert, Eye, EyeOff, LoaderCircle, X } from 'lucide-react';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { api } from './api.js';

// Endereço do site institucional (no Cloudflare, o site e o painel moram no mesmo domínio).
export const URL_SITE = import.meta.env.VITE_SITE_URL || '/';

// Título no padrão da marca: Playfair, um trecho em *itálico verde*.
export function Titulo({ texto, nivel = 1, className = '' }) {
  const Tag = `h${nivel}`;
  // Os textos ainda trazem *ênfase*; o destaque em itálico foi retirado do visual (título inteiro, uma voz só).
  return <Tag className={`titulo ${className}`}>{texto.replace(/\*/g, '')}</Tag>;
}

export function Rotulo({ children }) {
  return <span className="rotulo">{children}</span>;
}

export function Botao({ children, variante = 'cheio', carregando = false, icone: Icone, className = '', ...resto }) {
  return (
    <button className={`botao botao-${variante} ${className}`} disabled={carregando || resto.disabled} aria-busy={carregando || undefined} {...resto}>
      {carregando ? <LoaderCircle className="gira" size={18} aria-hidden="true" /> : Icone ? <Icone size={18} aria-hidden="true" /> : null}
      <span>{children}</span>
    </button>
  );
}

export function Campo({ rotulo, erro, dica, tipo = 'text', ...resto }) {
  const id = useId();
  const [visivel, setVisivel] = useState(false);
  const senha = tipo === 'password';
  return (
    <div className={`campo ${erro ? 'campo-erro' : ''}`}>
      <label htmlFor={id}>{rotulo}</label>
      <div className="campo-caixa">
        <input
          id={id}
          type={senha && visivel ? 'text' : tipo}
          aria-invalid={erro ? true : undefined}
          aria-describedby={erro ? `${id}-erro` : dica ? `${id}-dica` : undefined}
          {...resto}
        />
        {senha && (
          <button type="button" className="campo-olho" onClick={() => setVisivel(!visivel)} aria-label={visivel ? 'Ocultar senha' : 'Mostrar senha'}>
            {visivel ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        )}
      </div>
      {erro ? (
        <span className="campo-msg erro" id={`${id}-erro`} role="alert">{erro}</span>
      ) : dica ? (
        <span className="campo-msg" id={`${id}-dica`}>{dica}</span>
      ) : null}
    </div>
  );
}

export function Aviso({ children, tipo = 'erro' }) {
  if (!children) return null;
  return (
    <div className={`aviso aviso-${tipo}`} role={tipo === 'erro' ? 'alert' : 'status'}>
      <CircleAlert size={18} aria-hidden="true" />
      <span>{children}</span>
    </div>
  );
}

export function Carregando({ texto = 'Carregando…' }) {
  return (
    <div className="carregando" role="status">
      <span className="esqueleto" aria-hidden="true"><i /><i /><i /></span>
      <span className="sr">{texto}</span>
    </div>
  );
}

// ---------------------------------------------------------------- campos extras
export function AreaTexto({ rotulo, erro, dica, contador, ...resto }) {
  const id = useId();
  const tamanho = String(resto.value ?? '').length;
  return (
    <div className={`campo ${erro ? 'campo-erro' : ''}`}>
      <label htmlFor={id}>{rotulo}</label>
      <textarea id={id} aria-invalid={erro ? true : undefined} aria-describedby={`${id}-msg`} {...resto} />
      <span className={`campo-msg ${erro ? 'erro' : ''}`} id={`${id}-msg`} role={erro ? 'alert' : undefined}>
        {erro || dica}
        {contador && resto.maxLength ? <span className="contador">{tamanho}/{resto.maxLength}</span> : null}
      </span>
    </div>
  );
}

export function Seletor({ rotulo, opcoes, erro, ...resto }) {
  const id = useId();
  return (
    <div className={`campo ${erro ? 'campo-erro' : ''}`}>
      <label htmlFor={id}>{rotulo}</label>
      <select id={id} {...resto}>
        {opcoes.map((o) => (
          <option key={o.valor} value={o.valor}>{o.rotulo}</option>
        ))}
      </select>
      {erro && <span className="campo-msg erro" role="alert">{erro}</span>}
    </div>
  );
}

export function CampoCor({ rotulo, value, onChange }) {
  const id = useId();
  const valida = /^#[0-9A-Fa-f]{6}$/.test(value || '');
  return (
    <div className="campo">
      <label htmlFor={id}>{rotulo}</label>
      <div className="campo-cor">
        <input type="color" aria-label={`${rotulo}: seletor`} value={valida ? value : '#18334B'} onChange={(e) => onChange(e.target.value.toUpperCase())} />
        <input id={id} value={value || ''} placeholder="#RRGGBB" maxLength={7} onChange={(e) => onChange(e.target.value)} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- modal e confirmação
export function Modal({ titulo, texto, aoFechar, largo = false, children }) {
  const ref = useRef(null);
  const idTitulo = useId();
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) {
      d.showModal();
      // O showModal() foca o primeiro botão (fechar); o foco vai para o primeiro campo.
      (d.querySelector('[data-autofoco]') || d.querySelector('input:not([type=hidden]):not([type=file]), textarea, select'))?.focus();
    }
    const cancelar = (e) => {
      e.preventDefault();
      aoFechar();
    };
    d?.addEventListener('cancel', cancelar);
    return () => d?.removeEventListener('cancel', cancelar);
  }, [aoFechar]);
  return (
    <dialog ref={ref} className={`modal ${largo ? 'largo' : ''}`} aria-labelledby={idTitulo}>
      <button type="button" className="modal-fechar" onClick={aoFechar} aria-label="Fechar">
        <X size={20} />
      </button>
      <div id={idTitulo}>
        <Titulo nivel={2} texto={titulo} />
      </div>
      {texto && <p className="modal-texto">{texto}</p>}
      {children}
    </dialog>
  );
}

export function Confirmar({ titulo, texto, rotuloConfirmar = 'Confirmar', perigo = false, aoConfirmar, aoFechar }) {
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');
  async function confirmar() {
    setErro('');
    setEnviando(true);
    try {
      await aoConfirmar();
      aoFechar();
    } catch (f) {
      setErro(f.message);
    } finally {
      setEnviando(false);
    }
  }
  return (
    <Modal titulo={titulo} texto={texto} aoFechar={aoFechar}>
      <Aviso>{erro}</Aviso>
      <div className="modal-acoes">
        <Botao variante="contorno" onClick={aoFechar}>Cancelar</Botao>
        <Botao variante={perigo ? 'perigo' : 'cheio'} carregando={enviando} onClick={confirmar}>{rotuloConfirmar}</Botao>
      </div>
    </Modal>
  );
}

// ---------------------------------------------------------------- pequenos blocos
export function Selo({ tom = 'neutro', icone: Icone, children }) {
  return (
    <span className={`selo selo-${tom}`}>
      {Icone && <Icone size={14} aria-hidden="true" />}
      {children}
    </span>
  );
}

export function Vazio({ icone: Icone, titulo, texto, children }) {
  return (
    <div className="vazio">
      {Icone && <Icone size={26} aria-hidden="true" />}
      <h3>{titulo}</h3>
      {texto && <p>{texto}</p>}
      {children}
    </div>
  );
}

export function Abas({ abas, ativa, aoTrocar, rotulo }) {
  return (
    <div className="abas" role="tablist" aria-label={rotulo}>
      {abas.map((a) => (
        <button
          key={a.id}
          role="tab"
          type="button"
          aria-selected={ativa === a.id}
          className={`aba ${ativa === a.id ? 'ativa' : ''}`}
          onClick={() => aoTrocar(a.id)}
        >
          {a.rotulo}
          {a.contagem ? <span className="aba-contagem">{a.contagem}</span> : null}
        </button>
      ))}
    </div>
  );
}

export function ErroCarga({ erro, aoTentar }) {
  return (
    <div className="erro-carga" role="alert">
      <CircleAlert size={20} aria-hidden="true" />
      <span>{erro?.message || 'Não foi possível carregar.'}</span>
      {aoTentar && <Botao variante="contorno" onClick={aoTentar}>Tentar de novo</Botao>}
    </div>
  );
}

// ---------------------------------------------------------------- dados
// Busca na /api com estados de carregando/erro. `caminho` nulo = não busca.
export function useApi(caminho) {
  const [estado, setEstado] = useState({ dados: null, erro: null, carregando: Boolean(caminho) });
  const [versao, setVersao] = useState(0);
  useEffect(() => {
    if (!caminho) return undefined;
    let ativo = true;
    setEstado((e) => ({ ...e, carregando: true, erro: null }));
    api(caminho)
      .then((dados) => ativo && setEstado({ dados, erro: null, carregando: false }))
      .catch((erro) => ativo && setEstado((e) => ({ dados: e.dados, erro, carregando: false })));
    return () => {
      ativo = false;
    };
  }, [caminho, versao]);
  const recarregar = useCallback(() => setVersao((n) => n + 1), []);
  return { ...estado, recarregar, setDados: (fn) => setEstado((e) => ({ ...e, dados: typeof fn === 'function' ? fn(e.dados) : fn })) };
}

// ---------------------------------------------------------------- formatação
const FUSO = 'America/Sao_Paulo';
export function dataCurta(iso) {
  if (!iso) return '';
  const d = iso.length === 10 ? new Date(`${iso}T12:00:00Z`) : new Date(iso);
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', timeZone: iso.length === 10 ? 'UTC' : FUSO }).replace('.', '');
}
export function dataLonga(iso) {
  if (!iso) return '';
  const d = iso.length === 10 ? new Date(`${iso}T12:00:00Z`) : new Date(iso);
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric', timeZone: iso.length === 10 ? 'UTC' : FUSO });
}
export function dataHora(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: FUSO }).replace('.', '');
}
export function nomeDoMes(mes) {
  if (!mes) return '';
  const d = new Date(`${mes.slice(0, 7)}-01T12:00:00Z`);
  const t = d.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  return t.charAt(0).toUpperCase() + t.slice(1);
}
export function hojeISO() {
  const p = new Intl.DateTimeFormat('en-CA', { timeZone: FUSO, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  return p;
}
export const numero = (n) => (n === null || n === undefined ? '—' : Number(n).toLocaleString('pt-BR'));
