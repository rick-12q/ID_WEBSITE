// As seis telas do CRM ID: Hoje, Vendas, Follow-ups, Lista, CS · Jornada ID e Carteira.
import { useMemo, useState } from 'react';
import { Botao, Campo, Seletor, Vazio } from '../ui.jsx';
import { arrasto, CartaoLead, Etiqueta, Pessoa, PontoEtapa } from './comum.jsx';
import * as R from './regras.js';

// ------------------------------------------------------------------ Hoje
export function Hoje({ leads, contatos, log, porLead, dia, periodo, setPeriodo, acoes, irParaLista }) {
  const ind = useMemo(() => R.indicadores(leads, contatos, log, periodo, dia), [leads, contatos, log, periodo, dia]);
  const vendas = leads.filter((l) => !l.cs_etapa || l.etapa !== 'ganho');
  const aguardando = vendas.filter((l) => l.aguardando_desde).sort((a, b) => a.aguardando_desde.localeCompare(b.aguardando_desde));
  const atrasados = vendas.filter((l) => !l.aguardando_desde && R.emAberto(l) && l.proximo_followup && l.proximo_followup < dia);
  const hoje = vendas.filter((l) => !l.aguardando_desde && R.emAberto(l) && l.proximo_followup === dia);
  const primeira = vendas.filter((l) => l.etapa === 'lead' && (!l.proximo_followup || l.proximo_followup <= dia));
  const semPasso = vendas.filter((l) => R.emAberto(l) && !l.proximo_followup).length;
  const parados = vendas.filter((l) => R.parado(l, dia)).length;
  const clientes = leads.filter((l) => l.cs_etapa && l.cs_etapa !== 'churn');
  const mrr = clientes.reduce((s, l) => s + Number(l.valor_mensal || 0), 0);
  const emRenovacao = clientes.filter((l) => ['renovacao60', 'conversa'].includes(R.csEtapaVisivel(l, dia)));
  const fazerClientes = clientes.filter((l) => (l.cs_proximo_passo_em && l.cs_proximo_passo_em <= dia) || (R.progressoJornada(l, dia)?.vencidas || 0) > 0);
  const INDICADORES = [['novos', 'Novos contatos'], ['followups', 'Follow-ups feitos'], ['responderam', 'Responderam'], ['reunioes', 'Reuniões'], ['propostas', 'Propostas'], ['fechados', 'Fechados'], ['voltaram', 'Voltaram'], ['perdidos', 'Perdidos']];

  const Linha = ({ lead, destaque }) => (
    <li className={destaque ? 'destaque' : ''}>
      <button type="button" onClick={() => acoes.abrir(lead)}>
        <strong>{R.nomeLead(lead)}</strong>
        <span className="mudo">{R.ETAPA[lead.etapa].nome}{R.passoAtual(lead) ? ` · ${R.passoAtual(lead).rotulo} · ${R.passoAtual(lead).texto}` : ''}</span>
      </button>
      <Etiqueta dado={R.etiquetaAguardando(lead) || R.etiquetaFollowup(lead, dia)} />
      <Pessoa id={lead.responsavel} nome={false} />
      <Botao variante="contorno" className="botao-p" onClick={() => acoes.registrar(lead)}>Registrar</Botao>
    </li>
  );

  return (
    <div className="crm-hoje">
      <section className="crm-bloco">
        <div className="crm-bloco-cabeca">
          <h2>Visão geral</h2>
          <div className="pilulas" role="group" aria-label="Período">
            {[['semana', 'Semana'], ['mes', 'Mês'], ['30', '30 dias']].map(([id, rotulo]) => (
              <button key={id} type="button" className="pilula" aria-pressed={periodo === id} onClick={() => setPeriodo(id)}>{rotulo}</button>
            ))}
          </div>
        </div>
        <div className="crm-numeros">
          {INDICADORES.map(([k, rotulo], i) => (
            <div key={k} className="crm-numero" style={{ '--i': i }}>
              <b>{ind[k]}</b>
              <span>{rotulo}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="crm-bloco">
        <h2>Funil agora</h2>
        <div className="crm-funil">
          {R.ETAPAS.map((e) => {
            const n = leads.filter((l) => l.etapa === e.id && (e.id !== 'ganho' || (l.ganho_em && R.diferencaDias(l.ganho_em, dia) <= 30))).length;
            return (
              <button key={e.id} type="button" style={{ '--cor': e.cor }} onClick={() => irParaLista({ etapa: e.id })}>
                <b>{n}</b>
                <span>{e.nome}</span>
              </button>
            );
          })}
        </div>
      </section>

      <div className="crm-duas">
        <section className="crm-bloco">
          <div className="crm-bloco-cabeca">
            <h2>Para fazer hoje</h2>
            <span className="crm-atalhos-lista">
              <button type="button" onClick={() => irParaLista({ situacao: 'sem_passo' })}>{semPasso} sem próximo passo</button>
              <button type="button" onClick={() => irParaLista({ situacao: 'parado' })}>{parados} parados há mais de 7 dias</button>
            </span>
          </div>
          {!aguardando.length && !atrasados.length && !hoje.length && !primeira.length ? (
            <Vazio titulo="Tudo em dia." texto="Nenhum follow-up para hoje." />
          ) : (
            <>
              {aguardando.length > 0 && <Grupo titulo="Responderam e esperam a gente" tom="vermelho">{aguardando.map((l) => <Linha key={l.id} lead={l} destaque />)}</Grupo>}
              {atrasados.length > 0 && <Grupo titulo="Follow-ups atrasados">{atrasados.map((l) => <Linha key={l.id} lead={l} />)}</Grupo>}
              {hoje.length > 0 && <Grupo titulo="Follow-ups de hoje">{hoje.map((l) => <Linha key={l.id} lead={l} />)}</Grupo>}
              {primeira.length > 0 && <Grupo titulo="Primeira abordagem hoje">{primeira.map((l) => <Linha key={l.id} lead={l} />)}</Grupo>}
            </>
          )}
        </section>

        <section className="crm-bloco">
          <h2>Clientes e renovações</h2>
          <div className="crm-mini-numeros">
            <div><b>{clientes.length}</b><span>na carteira · {R.moeda(mrr)}/mês</span></div>
            <div><b>{emRenovacao.length}</b><span>em renovação ou transição</span></div>
            <div><b>{clientes.filter((l) => l.cs_etapa === 'onboarding').length}</b><span>em onboarding</span></div>
            <div><b>{clientes.filter((l) => l.cs_pausado).length}</b><span>pausados</span></div>
          </div>
          {fazerClientes.length > 0 && (
            <Grupo titulo="Clientes · para fazer hoje">
              {fazerClientes.map((l) => (
                <li key={l.id}>
                  <button type="button" onClick={() => acoes.abrirCs(l)}>
                    <strong>{R.nomeLead(l)}</strong>
                    <span className="mudo">{l.cs_proximo_passo_em && l.cs_proximo_passo_em <= dia ? l.cs_proximo_passo : R.progressoJornada(l, dia)?.rotulo}</span>
                  </button>
                  {(R.progressoJornada(l, dia)?.vencidas || 0) > 0 && <span className="crm-etiqueta tom-vermelho">{R.progressoJornada(l, dia).vencidas} vencida(s)</span>}
                </li>
              ))}
            </Grupo>
          )}
          {emRenovacao.length > 0 && (
            <Grupo titulo="Renovações">
              {emRenovacao.map((l) => (
                <li key={l.id}>
                  <button type="button" onClick={() => acoes.abrirCs(l)}>
                    <strong>{R.nomeLead(l)}</strong>
                    <span className="mudo">{R.moeda(l.valor_mensal)}{l.cs_valor_proposto ? ` → ${R.moeda(l.cs_valor_proposto)}` : ''}</span>
                  </button>
                  <Etiqueta dado={R.etiquetaRenovacao(l, dia)} />
                </li>
              ))}
            </Grupo>
          )}
        </section>
      </div>
    </div>
  );
}

function Grupo({ titulo, tom, children }) {
  return (
    <div className={`crm-grupo ${tom ? `tom-${tom}` : ''}`}>
      <h3>{titulo}</h3>
      <ul>{children}</ul>
    </div>
  );
}

// ------------------------------------------------------------------ Vendas (Kanban)
export function Vendas({ leads, porLead, dia, acoes }) {
  const [sobre, setSobre] = useState(null);
  return (
    <div className="crm-kanban">
      {R.ETAPAS.map((e) => {
        let col = leads.filter((l) => l.etapa === e.id);
        if (e.id === 'ganho') col = col.filter((l) => !l.ganho_em || R.diferencaDias(l.ganho_em, dia) <= 30);
        col.sort((a, b) => (a.proximo_followup || '9999').localeCompare(b.proximo_followup || '9999'));
        const soma = col.reduce((s, l) => s + Number(l.valor_mensal || 0), 0);
        return (
          <section
            key={e.id}
            className={`crm-coluna ${sobre === e.id ? 'sobre' : ''}`}
            style={{ '--cor': e.cor }}
            onDragOver={(ev) => {
              if (arrasto.tipo === 'lead' && arrasto.id) {
                ev.preventDefault();
                setSobre(e.id);
              }
            }}
            onDragLeave={() => setSobre(null)}
            onDrop={(ev) => {
              ev.preventDefault();
              setSobre(null);
              const id = arrasto.id || ev.dataTransfer.getData('text/plain');
              const lead = leads.find((l) => l.id === id);
              if (lead && lead.etapa !== e.id) acoes.mover(lead, e.id);
            }}
            aria-label={e.nome}
          >
            <header>
              <h2>{e.nome}</h2>
              <span>{col.length} · {R.moeda(soma)}</span>
            </header>
            <div className="crm-coluna-lista">
              {col.map((l) => (
                <CartaoLead key={l.id} lead={l} ultimo={porLead[l.id]?.find((c) => !c.sistema)} arrastavel aoAbrir={acoes.abrir} aoRegistrar={acoes.registrar} aoMover={acoes.mover} />
              ))}
              {!col.length && <p className="crm-coluna-vazia">Arraste um cartão para cá</p>}
            </div>
          </section>
        );
      })}
    </div>
  );
}

// ------------------------------------------------------------------ Follow-ups
export function Followups({ leads, porLead, dia, acoes }) {
  const abertos = leads.filter((l) => R.emAberto(l) || l.aguardando_desde);
  const grupos = [
    ['Responderam e esperam a gente', abertos.filter((l) => l.aguardando_desde), 'vermelho'],
    ['Atrasados', abertos.filter((l) => !l.aguardando_desde && l.proximo_followup && l.proximo_followup < dia)],
    ['Hoje', abertos.filter((l) => !l.aguardando_desde && l.proximo_followup === dia)],
    ['Próximos 7 dias', abertos.filter((l) => !l.aguardando_desde && l.proximo_followup > dia && R.diferencaDias(dia, l.proximo_followup) <= 7)],
    ['Mais adiante', abertos.filter((l) => !l.aguardando_desde && l.proximo_followup && R.diferencaDias(dia, l.proximo_followup) > 7)],
    ['Sem próximo passo definido', abertos.filter((l) => !l.aguardando_desde && !l.proximo_followup)],
  ];
  return (
    <div className="crm-followups">
      {grupos.map(([titulo, lista, tom]) =>
        lista.length ? (
          <Grupo key={titulo} titulo={`${titulo} · ${lista.length}`} tom={tom}>
            {lista
              .sort((a, b) => (a.proximo_followup || '').localeCompare(b.proximo_followup || ''))
              .map((l) => {
                const u = porLead[l.id]?.find((c) => !c.sistema);
                return (
                  <li key={l.id} className="crm-fu">
                    <button type="button" onClick={() => acoes.abrir(l)}>
                      <strong>{R.nomeLead(l)}</strong>
                      <span className="mudo">{R.ETAPA[l.etapa].nome} · {R.etiquetaEtapa(l, dia).texto}{R.passoAtual(l) ? ` · ${R.passoAtual(l).rotulo} · ${R.passoAtual(l).texto}` : ''}</span>
                      {u && <span className="crm-ultimo">{R.dataBr(u.dia)} · {u.resposta ? `${u.resposta === 'nao' ? 'não respondeu' : 'respondeu'} · ` : ''}{u.tem_print ? '📎 ' : ''}{u.texto.slice(0, 90)}</span>}
                    </button>
                    <Etiqueta dado={R.etiquetaAguardando(l) || R.etiquetaFollowup(l, dia)} />
                    <Pessoa id={l.responsavel} nome={false} />
                    {l.whatsapp && <a className="botao botao-contorno botao-p" href={`https://wa.me/55${l.whatsapp}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>}
                    <Botao variante="contorno" className="botao-p" onClick={() => acoes.registrar(l)}>Registrar contato</Botao>
                  </li>
                );
              })}
          </Grupo>
        ) : null
      )}
      {!abertos.length && <Vazio titulo="Nenhum lead em aberto." texto="Crie um contato para começar o funil." />}
    </div>
  );
}

// ------------------------------------------------------------------ Lista (busca e filtros)
export function filtrar(leads, porLead, filtros, dia) {
  const q = (filtros.busca || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  return leads.filter((l) => {
    if (filtros.etapa === 'aberto' && !R.emAberto(l)) return false;
    if (filtros.etapa && !['aberto', 'todas'].includes(filtros.etapa) && l.etapa !== filtros.etapa) return false;
    if (filtros.segmento && l.segmento !== filtros.segmento) return false;
    if (filtros.origem && l.origem !== filtros.origem) return false;
    const s = filtros.situacao;
    if (s === 'hoje' && l.proximo_followup !== dia) return false;
    if (s === 'atrasado' && !(l.proximo_followup && l.proximo_followup < dia)) return false;
    if (s === 'espera' && !l.aguardando_desde) return false;
    if (s === 'sem_passo' && !(R.emAberto(l) && !l.proximo_followup)) return false;
    if (s === 'parado' && !R.parado(l, dia)) return false;
    if (q) {
      const alvo = [l.empresa, l.contato, l.segmento, l.servico, l.origem, l.indicado_por, l.instagram, l.whatsapp, l.observacoes, ...(porLead[l.id] || []).map((c) => c.texto)]
        .join(' ')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase();
      if (!alvo.includes(q)) return false;
    }
    return true;
  });
}

export function Lista({ leads, todos, porLead, dia, filtros, setFiltros, acoes }) {
  const lista = filtrar(leads, porLead, filtros, dia).sort((a, b) => R.nomeLead(a).localeCompare(R.nomeLead(b), 'pt-BR'));
  const unicos = (k) => [...new Set(todos.map((l) => l[k]).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  const set = (k) => (e) => setFiltros({ ...filtros, [k]: e.target.value });
  return (
    <div className="crm-lista">
      <div className="crm-filtros">
        <Campo rotulo="Buscar" tipo="search" placeholder="Empresa, contato, @, telefone, observações, histórico…" value={filtros.busca || ''} onChange={set('busca')} />
        <Seletor rotulo="Etapa" value={filtros.etapa || 'aberto'} onChange={set('etapa')} opcoes={[{ valor: 'aberto', rotulo: 'Em aberto' }, { valor: 'todas', rotulo: 'Todas' }, ...R.ETAPAS.map((e) => ({ valor: e.id, rotulo: e.nome }))]} />
        <Seletor rotulo="Situação" value={filtros.situacao || ''} onChange={set('situacao')} opcoes={[{ valor: '', rotulo: 'Todas' }, { valor: 'hoje', rotulo: 'Follow-up hoje' }, { valor: 'atrasado', rotulo: 'Follow-up atrasado' }, { valor: 'espera', rotulo: 'Respondeu e espera retorno' }, { valor: 'sem_passo', rotulo: 'Sem próximo passo' }, { valor: 'parado', rotulo: 'Parado há mais de 7 dias' }]} />
        <Seletor rotulo="Segmento" value={filtros.segmento || ''} onChange={set('segmento')} opcoes={[{ valor: '', rotulo: 'Todos' }, ...unicos('segmento').map((s) => ({ valor: s, rotulo: s }))]} />
        <Seletor rotulo="Origem" value={filtros.origem || ''} onChange={set('origem')} opcoes={[{ valor: '', rotulo: 'Todas' }, ...unicos('origem').map((s) => ({ valor: s, rotulo: s }))]} />
        <Botao variante="contorno" onClick={() => setFiltros({ etapa: 'aberto' })}>Limpar filtros</Botao>
      </div>
      <p className="mudo crm-contagem">{lista.length} contato(s)</p>
      <div className="crm-tabela-rolagem">
        <table className="crm-tabela">
          <thead>
            <tr><th>Empresa e contato</th><th>Etapa</th><th>Responsável</th><th>Próximo passo</th><th>Último contato</th><th>Origem</th><th className="num">Valor/mês</th></tr>
          </thead>
          <tbody>
            {lista.map((l) => {
              const u = porLead[l.id]?.find((c) => !c.sistema);
              return (
                <tr key={l.id} tabIndex={0} onClick={() => acoes.abrir(l)} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), acoes.abrir(l))}>
                  <td><strong>{R.nomeLead(l)}</strong>{l.contato && l.empresa && <small>{l.contato}</small>}</td>
                  <td><PontoEtapa etapa={l.etapa} /><small>{R.etiquetaEtapa(l, dia).texto}</small></td>
                  <td><Pessoa id={l.responsavel} /></td>
                  <td><Etiqueta dado={R.etiquetaAguardando(l) || R.etiquetaFollowup(l, dia)} />{R.passoAtual(l) && <small>{R.passoAtual(l).rotulo}</small>}</td>
                  <td>{u ? <><small>{R.dataBr(u.dia)}{u.resposta ? ` · ${u.resposta === 'nao' ? 'não respondeu' : 'respondeu'}` : ''}</small><span className="crm-trecho">{u.texto.slice(0, 90)}</span></> : <small className="mudo">—</small>}</td>
                  <td>{l.origem}{l.indicado_por && <small>por {l.indicado_por}</small>}</td>
                  <td className="num">{l.valor_mensal ? R.moeda(l.valor_mensal) : '—'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ CS · Jornada ID
const ARRASTO_CS = { onboarding: true, ativo: true, conversa: true, renovado: true, upgrade: true, churn: true };
export function Cs({ leads, dia, acoes }) {
  const [sobre, setSobre] = useState(null);
  const clientes = leads.filter((l) => l.cs_etapa);
  return (
    <div className="crm-kanban crm-kanban-cs">
      {R.CS_ETAPAS.map((e) => {
        let col = clientes.filter((l) => R.csEtapaVisivel(l, dia) === e.id);
        if (e.id === 'churn') col = col.filter((l) => !l.cs_churn_em || R.diferencaDias(l.cs_churn_em, dia) <= 90);
        const soma = col.reduce((s, l) => s + Number(l.valor_mensal || 0), 0);
        return (
          <section
            key={e.id}
            className={`crm-coluna ${sobre === e.id ? 'sobre' : ''}`}
            style={{ '--cor': e.cor }}
            aria-label={e.nome}
            onDragOver={(ev) => {
              if (ARRASTO_CS[e.id] && arrasto.tipo === 'cs' && arrasto.id) {
                ev.preventDefault();
                setSobre(e.id);
              }
            }}
            onDragLeave={() => setSobre(null)}
            onDrop={(ev) => {
              ev.preventDefault();
              setSobre(null);
              const lead = clientes.find((l) => l.id === (arrasto.id || ev.dataTransfer.getData('text/plain')));
              if (lead && lead.cs_etapa !== e.id) acoes.moverCs(lead, e.id);
            }}
          >
            <header>
              <h2>{e.nome}</h2>
              <span>{col.length} · {R.moeda(soma)}</span>
            </header>
            <div className="crm-coluna-lista">
              {col.map((l) => <CartaoCliente key={l.id} lead={l} dia={dia} acoes={acoes} />)}
              {!col.length && <p className="crm-coluna-vazia">{e.calculada ? 'Entra sozinho, 60 dias antes da renovação' : 'Nenhum cliente'}</p>}
            </div>
          </section>
        );
      })}
    </div>
  );
}

function CartaoCliente({ lead, dia, acoes }) {
  const prog = R.progressoJornada(lead, dia);
  const cor = R.RESPONSAVEL[lead.responsavel]?.cor || '#8A9199';
  return (
    <article className="crm-cartao" style={{ '--faixa': cor }} draggable onDragStart={(e) => { arrasto.id = lead.id; arrasto.tipo = 'cs'; e.dataTransfer.setData('text/plain', lead.id); e.dataTransfer.effectAllowed = 'move'; }} onDragEnd={() => setTimeout(() => (arrasto.id = null), 0)}>
      <button type="button" className="crm-cartao-abrir" onClick={() => acoes.abrirCs(lead)}>
        <span className="crm-cartao-topo">
          <strong>{R.nomeLead(lead)}</strong>
          <span className="crm-valor">{R.moeda(lead.valor_mensal)}{lead.cs_valor_proposto ? ` → ${R.moeda(lead.cs_valor_proposto)}` : ''}</span>
        </span>
        <span className="crm-cartao-linha mudo">{[R.CS_SERVICOS[lead.cs_servico], lead.cs_plano].filter(Boolean).join(' · ')}</span>
        <span className="crm-etiquetas">
          {lead.cs_pausado && <span className="crm-etiqueta tom-amarelo">pausado</span>}
          <Etiqueta dado={R.etiquetaRenovacao(lead, dia)} />
          {lead.cs_etapa === 'onboarding' && lead.cs_inicio && (
            <span className={`crm-etiqueta ${R.diferencaDias(lead.cs_inicio, dia) + 1 > 30 ? 'tom-vermelho' : 'tom-neutro'}`}>dia {R.diferencaDias(lead.cs_inicio, dia) + 1} de 30</span>
          )}
          {lead.cs_ultima_indicacao && <span className="crm-etiqueta tom-verde">indicação pedida</span>}
        </span>
        {prog && (
          <span className="crm-progresso">
            <span className="crm-barra"><i style={{ width: `${(prog.feitos / prog.total) * 100}%` }} /></span>
            <small>{prog.rotulo}{prog.proximo ? ` · ${prog.proximo}` : ''}{prog.vencidas ? ` · ${prog.vencidas} vencida(s)` : ''}</small>
          </span>
        )}
        {lead.cs_proximo_passo && <span className="crm-passo">{lead.cs_proximo_passo}{lead.cs_proximo_passo_em ? ` · ${R.dataBr(lead.cs_proximo_passo_em)}` : ''}</span>}
      </button>
      <span className="crm-cartao-pe">
        <Pessoa id={lead.responsavel} />
        <select className="crm-mover" aria-label={`Mover ${R.nomeLead(lead)} para…`} value="" onChange={(e) => e.target.value && acoes.moverCs(lead, e.target.value)}>
          <option value="">Mover para…</option>
          {R.CS_ETAPAS.filter((e) => !e.calculada && e.id !== lead.cs_etapa).map((e) => <option key={e.id} value={e.id}>{e.nome}</option>)}
        </select>
        <button type="button" className="crm-registrar" onClick={() => acoes.registrar(lead)}>Registrar contato</button>
      </span>
    </article>
  );
}

// ------------------------------------------------------------------ Carteira
const URGENCIA = ['conversa', 'renovacao60', 'onboarding', 'upgrade', 'renovado', 'ativo', 'churn'];
export function Carteira({ leads, dia, acoes }) {
  const lista = leads
    .filter((l) => l.cs_etapa)
    .map((l) => ({ l, e: R.csEtapaVisivel(l, dia) }))
    .sort((a, b) => URGENCIA.indexOf(a.e) - URGENCIA.indexOf(b.e) || (a.l.cs_renovacao || '9').localeCompare(b.l.cs_renovacao || '9'));
  if (!lista.length) return <Vazio titulo="Nenhum cliente ainda." texto="Quando um lead vira Ganho, ele aparece aqui." />;
  return (
    <div className="crm-tabela-rolagem">
      <table className="crm-tabela">
        <thead>
          <tr><th>Cliente</th><th>Etapa no CS</th><th>Serviço e plano</th><th className="num">Valor</th><th>Renovação</th><th>Próximo passo</th><th>Jornada</th></tr>
        </thead>
        <tbody>
          {lista.map(({ l, e }) => {
            const prog = R.progressoJornada(l, dia);
            return (
              <tr key={l.id} tabIndex={0} onClick={() => acoes.abrirCs(l)} onKeyDown={(ev) => (ev.key === 'Enter' || ev.key === ' ') && (ev.preventDefault(), acoes.abrirCs(l))}>
                <td><strong>{R.nomeLead(l)}</strong><small><Pessoa id={l.responsavel} /></small></td>
                <td><PontoEtapa etapa={e} cs /></td>
                <td>{R.CS_SERVICOS[l.cs_servico]}{l.cs_plano && <small>{l.cs_plano}</small>}</td>
                <td className="num">{R.moeda(l.valor_mensal)}{l.cs_valor_proposto ? <small>→ {R.moeda(l.cs_valor_proposto)}</small> : null}</td>
                <td><Etiqueta dado={R.etiquetaRenovacao(l, dia)} /></td>
                <td>{l.cs_proximo_passo}{l.cs_proximo_passo_em && <small>{R.dataBr(l.cs_proximo_passo_em)}</small>}</td>
                <td>{prog ? <>{prog.rotulo}{prog.vencidas ? <small className="tom-texto-vermelho">{prog.vencidas} vencida(s)</small> : null}</> : '—'}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
