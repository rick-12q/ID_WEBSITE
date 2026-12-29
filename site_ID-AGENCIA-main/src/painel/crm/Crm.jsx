// CRM ID: painel comercial e de sucesso do cliente. Exclusivo da equipe ID.
import { Download, Plus } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../api.js';
import { Abas, Botao, Carregando, ErroCarga, Titulo } from '../ui.jsx';
import { agrupar, exportarCsv, useAvisos, useHoje, useLembrado } from './comum.jsx';
import { FichaCs, FichaLead, RegistrarContato } from './fichas.jsx';
import * as R from './regras.js';
import { Carteira, Cs, Followups, Hoje, Lista, Vendas } from './telas.jsx';
import './crm.css';

const ABAS = [
  { id: 'hoje', rotulo: 'Hoje' },
  { id: 'vendas', rotulo: 'Vendas' },
  { id: 'followups', rotulo: 'Follow-ups' },
  { id: 'lista', rotulo: 'Lista' },
  { id: 'cs', rotulo: 'CS · Jornada ID' },
  { id: 'carteira', rotulo: 'Carteira de clientes' },
];
const FILTROS_PESSOA = [['todos', 'Todos'], ['isa', 'Isa'], ['duda', 'Duda'], ['socias', 'Isa e Duda'], ['equipe', 'Equipe']];

export default function Crm() {
  const [dados, setDados] = useState(null);
  const [erro, setErro] = useState(null);
  const [aba, setAba] = useLembrado('aba', 'hoje');
  const [pessoa, setPessoa] = useLembrado('pessoa', 'todos');
  const [periodo, setPeriodo] = useLembrado('periodo', 'semana');
  const [filtros, setFiltros] = useLembrado('filtros', { etapa: 'aberto' });
  const [modal, setModal] = useState(null); // { tipo: 'lead'|'novo'|'contato'|'cs', id }
  const [avisar, avisos] = useAvisos();
  const dia = useHoje();

  const carregar = useCallback(async () => {
    try {
      setDados(await api('crm'));
      setErro(null);
    } catch (f) {
      setErro(f);
    }
  }, []);
  useEffect(() => {
    carregar();
  }, [carregar]);

  // A tela da outra sócia se atualiza sozinha: ao voltar para a aba e a cada 30 s (com nada aberto)
  useEffect(() => {
    const aoVoltar = () => document.visibilityState === 'visible' && carregar();
    document.addEventListener('visibilitychange', aoVoltar);
    const t = setInterval(() => document.visibilityState === 'visible' && !modal && carregar(), 30000);
    return () => {
      document.removeEventListener('visibilitychange', aoVoltar);
      clearInterval(t);
    };
  }, [carregar, modal]);

  const todos = dados?.leads || [];
  const leads = useMemo(() => todos.filter((l) => R.daPessoa(l.responsavel, pessoa)), [todos, pessoa]);
  const porLead = useMemo(() => agrupar(dados?.contatos || []), [dados]);
  const leadDe = (id) => todos.find((l) => l.id === id);

  // Gravações do mesmo lead entram numa fila, uma de cada vez, sempre com a versão mais nova.
  const fila = useRef({});
  const versoes = useRef({});
  function salvarLead(lead, campos, nota) {
    if (!lead) return gravarLead(null, campos, nota);
    const anterior = fila.current[lead.id] || Promise.resolve();
    const agora = anterior.catch(() => {}).then(() => gravarLead(lead, campos, nota));
    fila.current[lead.id] = agora;
    return agora;
  }

  // Grava e mantém a tela em dia. Conflito de versão: mostra os dados novos e avisa.
  async function gravarLead(lead, campos, nota) {
    try {
      const versao = lead ? Math.max(lead.versao, versoes.current[lead.id] || 0) : null;
      const r = lead
        ? await api(`crm/leads/${lead.id}`, { metodo: 'POST', corpo: { versao, campos, nota } })
        : await api('crm/leads', { metodo: 'POST', corpo: campos });
      versoes.current[r.lead.id] = r.lead.versao;
      avisar(r.aviso || (lead ? 'Salvo.' : `${R.nomeLead(r.lead)} criado.`));
      await carregar();
      if (!lead) setModal(null);
      else if (campos.etapa === 'ganho' && r.lead.cs_etapa) setModal(null);
      return r.lead;
    } catch (f) {
      if (f.status === 409 || f.dados?.lead) {
        if (f.dados?.lead) versoes.current[f.dados.lead.id] = f.dados.lead.versao;
        avisar(f.message, 'erro');
        await carregar();
      }
      throw f;
    }
  }

  async function registrar(lead, campos, imagem, printFalhou) {
    const r = await api(`crm/leads/${lead.id}/contatos`, { metodo: 'POST', corpo: campos });
    let aviso = r.aviso;
    if (imagem) {
      try {
        await api(`crm/contatos/${r.contato.id}/print`, { metodo: 'POST', arquivo: imagem });
      } catch {
        aviso = 'Contato salvo, mas o print não subiu. Tente anexar de novo editando o contato.';
      }
    } else if (printFalhou) aviso = 'Contato salvo sem o print (imagem grande demais).';
    avisar(aviso, imagem || !printFalhou ? 'ok' : 'erro');
    setModal(null);
    await carregar();
  }

  const acoes = {
    abrir: (l) => setModal({ tipo: 'lead', id: l.id }),
    abrirCs: (l) => setModal({ tipo: 'cs', id: l.id }),
    registrar: (l) => setModal({ tipo: 'contato', id: l.id }),
    mover: async (l, etapa) => {
      try {
        await salvarLead(l, { etapa });
      } catch (f) {
        if (f.status !== 409) avisar(f.message, 'erro');
      }
    },
    moverCs: (l, etapa) => {
      // Renovado, Upgrade e Churn pedem dados: abre a ficha com o formulário
      if (['renovado', 'upgrade', 'churn'].includes(etapa)) return setModal({ tipo: 'cs', id: l.id });
      return salvarLead(l, { cs_etapa: etapa }).catch((f) => f.status !== 409 && avisar(f.message, 'erro'));
    },
  };

  if (erro && !dados) return <ErroCarga erro={erro} aoTentar={carregar} />;
  if (!dados) return <Carregando texto="Carregando o CRM…" />;

  const aberto = modal?.id ? leadDe(modal.id) : null;
  const vendas = ['hoje', 'vendas', 'followups', 'lista'].includes(aba);
  const followupsAFazer = leads.filter((l) => l.aguardando_desde || (R.emAberto(l) && l.proximo_followup && l.proximo_followup <= dia)).length;
  const propostas = leads.filter((l) => l.etapa === 'proposta' || l.etapa === 'negociacao');
  const clientes = leads.filter((l) => l.cs_etapa && l.cs_etapa !== 'churn');
  const mrr = clientes.reduce((s, l) => s + Number(l.valor_mensal || 0), 0);
  const risco = clientes.filter((l) => ['renovacao60', 'conversa'].includes(R.csEtapaVisivel(l, dia)));
  const mes = dia.slice(0, 7);
  const doMes = (campo, valor) => (dados.log || []).filter((x) => x.funil === 'cs' && x.para === valor && x.dia.startsWith(mes) && leads.some((l) => l.id === x.lead_id)).length;

  return (
    <div className="pagina crm">
      <header className="crm-topo">
        <div>
          <Titulo texto="CRM *ID*." />
          <p className="mudo">Prospecção, follow-up, carteira e Jornada ID. Só a equipe ID vê esta página.</p>
        </div>
        <div className="linha-botoes">
          <Botao variante="contorno" icone={Download} onClick={() => exportarCsv(todos, dados.contatos, dia)}>Exportar CSV</Botao>
          <Botao icone={Plus} onClick={() => setModal({ tipo: 'novo' })}>Novo contato</Botao>
        </div>
      </header>

      <div className="crm-pessoas pilulas" role="group" aria-label="Filtrar por pessoa">
        {FILTROS_PESSOA.map(([id, rotulo]) => (
          <button key={id} type="button" className="pilula" aria-pressed={pessoa === id} onClick={() => setPessoa(id)}>
            {id !== 'todos' && <i className="crm-cor-pessoa" style={{ background: R.RESPONSAVEL[id].cor }} aria-hidden="true" />}
            {rotulo}
          </button>
        ))}
      </div>

      <div className="crm-indicadores" aria-label="Indicadores">
        {vendas ? (
          <>
            <div><b>{followupsAFazer}</b><span>follow-ups para fazer</span></div>
            <div><b>{leads.filter(R.emAberto).length}</b><span>leads em prospecção</span></div>
            <div><b>{propostas.length}</b><span>propostas em aberto · {R.moeda(propostas.reduce((s, l) => s + Number(l.valor_mensal || 0), 0))}</span></div>
            <div><b>{clientes.length}</b><span>carteira ativa · {R.moeda(mrr)}</span></div>
          </>
        ) : (
          <>
            <div><b>{R.moeda(mrr)}</b><span>MRR</span></div>
            <div><b>{R.moeda(risco.reduce((s, l) => s + Number(l.valor_mensal || 0), 0))}</b><span>MRR em risco · {risco.length} em renovação</span></div>
            <div><b>{clientes.filter((l) => l.cs_etapa === 'onboarding').length}</b><span>em onboarding</span></div>
            <div><b>{doMes('cs', 'upgrade')} · {doMes('cs', 'churn')}</b><span>upgrades · churns no mês</span></div>
            <div><b>{clientes.filter((l) => l.cs_ultima_indicacao?.startsWith(mes)).length}</b><span>indicações pedidas no mês</span></div>
          </>
        )}
      </div>

      <Abas rotulo="Telas do CRM" ativa={aba} aoTrocar={setAba} abas={ABAS.map((a) => (a.id === 'followups' ? { ...a, contagem: followupsAFazer } : a))} />

      <div className="crm-tela" key={aba}>
        {aba === 'hoje' && <Hoje leads={leads} contatos={dados.contatos} log={dados.log} porLead={porLead} dia={dia} periodo={periodo} setPeriodo={setPeriodo} acoes={acoes} irParaLista={(f) => { setFiltros({ etapa: 'todas', ...f }); setAba('lista'); }} />}
        {aba === 'vendas' && <Vendas leads={leads} porLead={porLead} dia={dia} acoes={acoes} />}
        {aba === 'followups' && <Followups leads={leads} porLead={porLead} dia={dia} acoes={acoes} />}
        {aba === 'lista' && <Lista leads={leads} todos={todos} porLead={porLead} dia={dia} filtros={filtros} setFiltros={setFiltros} acoes={acoes} />}
        {aba === 'cs' && <Cs leads={leads} dia={dia} acoes={acoes} />}
        {aba === 'carteira' && <Carteira leads={leads} dia={dia} acoes={acoes} />}
      </div>

      {modal?.tipo === 'novo' && <FichaLead lead={null} eu={dados.eu} aoFechar={() => setModal(null)} aoSalvar={salvarLead} />}
      {modal?.tipo === 'lead' && aberto && (
        <FichaLead
          lead={aberto}
          contatos={porLead[aberto.id] || []}
          eu={dados.eu}
          aoFechar={() => setModal(null)}
          aoSalvar={salvarLead}
          aoRegistrar={acoes.registrar}
          aoAbrirCs={acoes.abrirCs}
          aoExcluir={async (l) => {
            await api(`crm/leads/${l.id}/excluir`, { metodo: 'POST' });
            avisar(`${R.nomeLead(l)} excluído.`);
            setModal(null);
            carregar();
          }}
          aoEditarContato={async (c, campos) => {
            await api(`crm/contatos/${c.id}`, { metodo: 'POST', corpo: campos });
            avisar('Contato atualizado. O próximo follow-up não mudou.');
            carregar();
          }}
          aoExcluirContato={async (c) => {
            await api(`crm/contatos/${c.id}/excluir`, { metodo: 'POST' });
            avisar('Contato excluído.');
            carregar();
          }}
        />
      )}
      {modal?.tipo === 'contato' && aberto && <RegistrarContato lead={aberto} eu={dados.eu} aoFechar={() => setModal(null)} aoSalvar={registrar} />}
      {modal?.tipo === 'cs' && aberto && (
        <FichaCs
          lead={aberto}
          contatos={porLead[aberto.id] || []}
          dia={dia}
          aoFechar={() => setModal(null)}
          aoSalvar={salvarLead}
          aoRegistrar={acoes.registrar}
          aoAbrirLead={acoes.abrir}
        />
      )}
      {avisos}
    </div>
  );
}
