// Peças comuns do CRM ID: etiquetas, cartão do lead, avisos e exportação.
import { AtSign as Instagram, MessageCircle, Mail } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import * as R from './regras.js';

// O que está sendo arrastado agora (o dataTransfer nem sempre expõe o conteúdo durante o arrasto)
export const arrasto = { id: null, tipo: null };

export function Etiqueta({ dado, className = '' }) {
  if (!dado) return null;
  return <span className={`crm-etiqueta tom-${dado.tom} ${className}`}>{dado.texto}</span>;
}

export function Pessoa({ id, nome = true }) {
  const p = R.RESPONSAVEL[id] || R.RESPONSAVEL.equipe;
  return (
    <span className="crm-pessoa">
      <i style={{ background: p.cor }} aria-hidden="true" />
      {nome && p.nome}
    </span>
  );
}

export function PontoEtapa({ etapa, cs = false }) {
  const e = (cs ? R.CS_ETAPA : R.ETAPA)[etapa];
  if (!e) return null;
  return (
    <span className="crm-ponto-etapa">
      <i style={{ background: e.cor }} aria-hidden="true" />
      {e.nome}
    </span>
  );
}

export const linkWhats = (n) => `https://wa.me/55${String(n).replace(/\D/g, '')}`;
export const linkInsta = (u) => `https://instagram.com/${u}`;

export function Atalhos({ lead }) {
  return (
    <span className="crm-atalhos">
      {lead.whatsapp && (
        <a href={linkWhats(lead.whatsapp)} target="_blank" rel="noopener noreferrer" aria-label={`WhatsApp de ${R.nomeLead(lead)}`} onClick={(e) => e.stopPropagation()}>
          <MessageCircle size={16} />
        </a>
      )}
      {lead.instagram && (
        <a href={linkInsta(lead.instagram)} target="_blank" rel="noopener noreferrer" aria-label={`Instagram de ${R.nomeLead(lead)}`} onClick={(e) => e.stopPropagation()}>
          <Instagram size={16} />
        </a>
      )}
      {lead.email && (
        <a href={`mailto:${lead.email}`} aria-label={`E-mail de ${R.nomeLead(lead)}`} onClick={(e) => e.stopPropagation()}>
          <Mail size={16} />
        </a>
      )}
    </span>
  );
}

// Cartão do lead (Vendas): leva a cor de quem cuida dele
export function CartaoLead({ lead, ultimo, aoAbrir, aoRegistrar, aoMover, arrastavel = false }) {
  const p = R.passoAtual(lead);
  const cor = R.RESPONSAVEL[lead.responsavel]?.cor || R.RESPONSAVEL.equipe.cor;
  return (
    <article
      className={`crm-cartao ${lead.aguardando_desde ? 'espera' : ''}`}
      style={{ '--cor-resp': cor.startsWith('linear') ? '#566746' : cor, '--faixa': cor }}
      draggable={arrastavel}
      onDragStart={(e) => {
        arrasto.id = lead.id;
        arrasto.tipo = 'lead';
        e.dataTransfer.setData('text/plain', lead.id);
        e.dataTransfer.effectAllowed = 'move';
        e.currentTarget.classList.add('arrastando');
      }}
      onDragEnd={(e) => {
        e.currentTarget.classList.remove('arrastando');
        setTimeout(() => (arrasto.id = null), 0);
      }}
    >
      <button type="button" className="crm-cartao-abrir" onClick={() => aoAbrir(lead)}>
        <span className="crm-cartao-topo">
          <strong>{R.nomeLead(lead)}</strong>
          {lead.valor_mensal ? <span className="crm-valor">{R.moeda(lead.valor_mensal)}/mês</span> : null}
        </span>
        {lead.contato && lead.empresa && <span className="crm-cartao-linha">{lead.contato}</span>}
        <span className="crm-cartao-linha mudo">{[lead.servico, lead.segmento, lead.origem].filter(Boolean).join(' · ')}</span>
        <span className="crm-etiquetas">
          {lead.segmento === 'Medicina' && <span className="crm-etiqueta tom-azul">Medicina</span>}
          <Etiqueta dado={R.etiquetaAguardando(lead)} />
          <Etiqueta dado={R.etiquetaFollowup(lead)} />
          <Etiqueta dado={R.etiquetaEtapa(lead)} />
        </span>
        {p && <span className="crm-passo">{p.rotulo} · {p.texto}</span>}
        {ultimo && <span className="crm-ultimo">Último: {R.dataBr(ultimo.dia)} · {ultimo.texto.slice(0, 70)}</span>}
      </button>
      <span className="crm-cartao-pe">
        <Pessoa id={lead.responsavel} />
        <Atalhos lead={lead} />
        {aoMover && (
          <select className="crm-mover" aria-label={`Mover ${R.nomeLead(lead)} para…`} value="" onChange={(e) => e.target.value && aoMover(lead, e.target.value)}>
            <option value="">Mover para…</option>
            {R.ETAPAS.filter((e) => e.id !== lead.etapa).map((e) => <option key={e.id} value={e.id}>{e.nome}</option>)}
          </select>
        )}
        <button type="button" className="crm-registrar" onClick={() => aoRegistrar(lead)}>Registrar contato</button>
      </span>
    </article>
  );
}

// Avisos de uma linha depois de cada ação
export function useAvisos() {
  const [lista, setLista] = useState([]);
  const n = useRef(0);
  const avisar = useCallback((texto, tom = 'ok') => {
    if (!texto) return;
    const id = (n.current += 1);
    setLista((l) => [...l.slice(-2), { id, texto, tom }]);
    setTimeout(() => setLista((l) => l.filter((a) => a.id !== id)), 4200);
  }, []);
  const elemento = (
    <div className="crm-avisos" role="status" aria-live="polite">
      {lista.map((a) => <div key={a.id} className={`crm-aviso tom-${a.tom}`}>{a.texto}</div>)}
    </div>
  );
  return [avisar, elemento];
}

// Relógio do CRM: recalcula "hoje", atrasos e contadores na virada do dia (regra 17)
export function useHoje() {
  const [dia, setDia] = useState(R.hoje());
  useEffect(() => {
    const t = setInterval(() => setDia(R.hoje()), 60000);
    return () => clearInterval(t);
  }, []);
  return dia;
}

// Preferências da tela lembradas no navegador de cada pessoa
export function useLembrado(chave, inicial) {
  const [valor, setValor] = useState(() => {
    try {
      const v = localStorage.getItem(`crm-id:${chave}`);
      return v === null ? inicial : JSON.parse(v);
    } catch {
      return inicial;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(`crm-id:${chave}`, JSON.stringify(valor));
    } catch {
      // armazenamento indisponível: segue só na memória
    }
  }, [chave, valor]);
  return [valor, setValor];
}

// Print: reduz no navegador antes de subir (até 1600 px, JPEG)
export async function reduzirImagem(arquivo, maximo = 1600) {
  const url = URL.createObjectURL(arquivo);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const escala = Math.min(1, maximo / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * escala);
    c.height = Math.round(img.naturalHeight * escala);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    for (const q of [0.82, 0.7, 0.55]) {
      const blob = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', q));
      if (blob && blob.size < 1.45 * 1024 * 1024) return blob;
    }
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}

// CSV para o Excel: ponto e vírgula, BOM para acentos
export function exportarCsv(leads, contatos, dia) {
  const porLead = agrupar(contatos);
  const colunas = [
    ['Empresa', (l) => l.empresa], ['Contato', (l) => l.contato], ['Segmento', (l) => l.segmento], ['WhatsApp', (l) => l.whatsapp], ['Instagram', (l) => l.instagram && `@${l.instagram}`],
    ['E-mail', (l) => l.email], ['Origem', (l) => l.origem], ['Indicado por', (l) => l.indicado_por], ['Serviço', (l) => l.servico], ['Valor mensal', (l) => l.valor_mensal],
    ['Responsável', (l) => R.RESPONSAVEL[l.responsavel]?.nome], ['Etapa', (l) => R.ETAPA[l.etapa]?.nome], ['Dias na etapa', (l) => R.diasNaEtapa(l, dia)], ['1º contato', (l) => l.primeiro_contato_em],
    ['Próximo follow-up', (l) => l.proximo_followup], ['Cadência', (l) => (l.cad_trilha ? R.CADENCIAS[l.cad_trilha].nome : '')], ['Passo', (l) => R.passoAtual(l)?.rotulo], ['Observações', (l) => l.observacoes],
    ['Etapa no CS', (l) => R.CS_ETAPA[R.csEtapaVisivel(l, dia)]?.nome], ['Serviço CS', (l) => R.CS_SERVICOS[l.cs_servico]], ['Plano', (l) => l.cs_plano], ['Valor proposto', (l) => l.cs_valor_proposto],
    ['Início do contrato', (l) => l.cs_inicio], ['Renovação', (l) => l.cs_renovacao], ['Próximo passo', (l) => l.cs_proximo_passo], ['Data do próximo passo', (l) => l.cs_proximo_passo_em],
    ['Pausado', (l) => (l.cs_pausado ? 'sim' : '')], ['Motivo do churn', (l) => R.MOTIVOS_CHURN[l.cs_motivo_churn]], ['Última indicação pedida', (l) => l.cs_ultima_indicacao],
    ['Último contato', (l) => { const u = porLead[l.id]?.[0]; return u ? `${u.dia} · ${u.texto}` : ''; }],
    ['Histórico', (l) => (porLead[l.id] || []).map((c) => `${c.dia} ${R.RESPONSAVEL[c.por]?.nome || ''}: ${c.texto}`).join(' | ')],
  ];
  const celula = (v) => {
    const t = v === null || v === undefined ? '' : String(v).replace(/\r?\n/g, ' ');
    return /[;"\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
  };
  const linhas = [colunas.map((c) => c[0]).join(';'), ...leads.map((l) => colunas.map(([, f]) => celula(f(l))).join(';'))];
  const blob = new Blob([`\ufeff${linhas.join('\r\n')}`], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `crm-id-${dia}.csv`;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

export function agrupar(contatos) {
  const g = {};
  for (const c of contatos) (g[c.lead_id] ||= []).push(c);
  return g;
}
