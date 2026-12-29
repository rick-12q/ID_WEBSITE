// Fichas do CRM ID: lead (vendas), registro de contato, histórico e cliente no CS.
import { Check, ImagePlus, Pencil, Trash2, X } from 'lucide-react';
import { useEffect, useId, useMemo, useState } from 'react';
import { api } from '../api.js';
import { AreaTexto, Aviso, Botao, Campo, Modal, Seletor } from '../ui.jsx';
import { Atalhos, Etiqueta, Pessoa, reduzirImagem } from './comum.jsx';
import * as R from './regras.js';

const opcoes = (lista, vazio) => [...(vazio ? [{ valor: '', rotulo: vazio }] : []), ...lista.map((x) => (typeof x === 'string' ? { valor: x, rotulo: x } : x))];
const OP_RESP = R.RESPONSAVEIS.map((r) => ({ valor: r.id, rotulo: r.nome }));
const OP_ETAPAS = R.ETAPAS.map((e) => ({ valor: e.id, rotulo: e.nome }));

// Campo de texto com sugestões (datalist)
function Sugestoes({ rotulo, lista, ...resto }) {
  const id = useId();
  return (
    <>
      <Campo rotulo={rotulo} list={id} {...resto} />
      <datalist id={id}>{lista.map((s) => <option key={s} value={s} />)}</datalist>
    </>
  );
}

// Só os campos alterados vão para a /api (assim duas pessoas editando campos diferentes não se atrapalham)
function diferenca(original, editado) {
  const d = {};
  for (const [k, val] of Object.entries(editado)) {
    const antes = original[k] ?? '';
    if (String(val ?? '') !== String(antes ?? '')) d[k] = val === '' ? null : val;
  }
  return d;
}

// ------------------------------------------------------------------ ficha do lead
export function FichaLead({ lead, contatos, eu, aoFechar, aoSalvar, aoRegistrar, aoAbrirCs, aoExcluir, aoEditarContato, aoExcluirContato }) {
  const novo = !lead?.id;
  const inicial = useMemo(
    () => ({
      empresa: lead?.empresa || '', contato: lead?.contato || '', segmento: lead?.segmento || '', whatsapp: lead?.whatsapp || '', instagram: lead?.instagram || '', email: lead?.email || '',
      origem: lead?.origem || '', indicado_por: lead?.indicado_por || '', servico: lead?.servico || '', valor_mensal: lead?.valor_mensal ?? '',
      responsavel: lead?.responsavel || eu || 'equipe', etapa: lead?.etapa || 'lead', proximo_followup: lead?.proximo_followup || '', cad_modo: lead?.cad_modo || 'auto',
      cad_inicio: lead?.cad_inicio || '', observacoes: lead?.observacoes || '',
    }),
    [lead, eu]
  );
  const [f, setF] = useState(inicial);
  const [erro, setErro] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [confirmar, setConfirmar] = useState(false);
  useEffect(() => setF(inicial), [inicial]);
  const campo = (k) => ({ value: f[k] ?? '', onChange: (e) => setF({ ...f, [k]: e.target.value }) });
  const erroDe = (k) => (erro?.dados?.campo === k ? erro.message : undefined);

  async function salvar(e) {
    e.preventDefault();
    setErro(null);
    setEnviando(true);
    try {
      if (novo) await aoSalvar(null, Object.fromEntries(Object.entries(f).filter(([, v]) => v !== '')));
      else {
        const campos = diferenca(inicial, f);
        if (!Object.keys(campos).length) return aoFechar();
        await aoSalvar(lead, campos);
      }
    } catch (falha) {
      setErro(falha);
    } finally {
      setEnviando(false);
    }
  }

  const p = lead && R.passoAtual(lead);
  const trilha = lead?.cad_trilha ? R.CADENCIAS[lead.cad_trilha] : null;

  return (
    <Modal titulo={novo ? 'Novo *contato*.' : `${R.nomeLead(lead)}.`} aoFechar={aoFechar} largo>
      {!novo && (
        <div className="crm-ficha-topo">
          <Atalhos lead={lead} />
          <Etiqueta dado={R.etiquetaAguardando(lead)} />
          <Etiqueta dado={R.etiquetaEtapa(lead)} />
          <span className="espaco" />
          <Botao type="button" variante="contorno" onClick={() => aoRegistrar(lead)}>Registrar contato</Botao>
          {lead.cs_etapa ? (
            <Botao type="button" variante="contorno" onClick={() => aoAbrirCs(lead)}>Ver no CS</Botao>
          ) : (
            lead.etapa !== 'ganho' && <Botao type="button" variante="contorno" onClick={() => aoSalvar(lead, { etapa: 'ganho' })}>Virou cliente → levar para o CS</Botao>
          )}
        </div>
      )}
      <form className="form crm-form" onSubmit={salvar} noValidate>
        <div className="form-grade">
          <Campo rotulo="Empresa / marca" maxLength={200} erro={erroDe('empresa')} {...campo('empresa')} />
          <Campo rotulo="Pessoa de contato" maxLength={200} erro={erroDe('contato')} {...campo('contato')} />
          <Sugestoes rotulo="Segmento" lista={R.SEGMENTOS} maxLength={100} {...campo('segmento')} />
          <Campo rotulo="WhatsApp" tipo="tel" inputMode="tel" placeholder="(15) 99999-9999" erro={erroDe('whatsapp')} {...campo('whatsapp')} />
          <Campo rotulo="Instagram" placeholder="@perfil" erro={erroDe('instagram')} {...campo('instagram')} />
          <Campo rotulo="E-mail" tipo="email" erro={erroDe('email')} {...campo('email')} />
          <Seletor rotulo="Origem" opcoes={opcoes(R.ORIGENS, 'Escolha')} {...campo('origem')} />
          {f.origem === 'Indicação' && <Campo rotulo="Indicado por" maxLength={200} {...campo('indicado_por')} />}
          <Sugestoes rotulo="Serviço de interesse" lista={R.SERVICOS} maxLength={100} {...campo('servico')} />
          <Campo rotulo="Valor mensal (R$)" inputMode="decimal" erro={erroDe('valor_mensal')} {...campo('valor_mensal')} />
          <Seletor rotulo="Responsável" opcoes={OP_RESP} {...campo('responsavel')} />
          <Seletor rotulo="Etapa" opcoes={OP_ETAPAS} {...campo('etapa')} />
          <Campo rotulo="Próximo follow-up" tipo="date" erro={erroDe('proximo_followup')} {...campo('proximo_followup')} />
          <Seletor rotulo="Cadência de follow-up" opcoes={Object.entries(R.MODOS_CADENCIA).map(([valor, rotulo]) => ({ valor, rotulo }))} {...campo('cad_modo')} />
          {!novo && lead.cad_trilha && <Campo rotulo="Cadência começou em" tipo="date" dica="Mudar esta data recalcula o próximo passo." {...campo('cad_inicio')} />}
        </div>
        {trilha && (
          <div className="crm-trilha" aria-label={`Cadência ${trilha.nome}`}>
            <span className="crm-trilha-nome">{trilha.nome} · {lead.cad_estado === 'pausada' ? 'pausada (respondeu)' : lead.cad_estado === 'encerrada' ? 'encerrada sem resposta' : lead.cad_estado}</span>
            <ol>
              {trilha.passos.map((passo, i) => {
                const feito = i < lead.cad_passo || lead.cad_estado === 'encerrada';
                return (
                  <li key={i} className={feito ? 'feito' : p?.indice === i ? 'atual' : ''}>
                    <b>{feito ? '✓' : `D+${passo.d}`}</b>
                    <span>{passo.texto}</span>
                    <small>{R.dataBr(R.dataDoPasso(lead.cad_trilha, lead.cad_inicio, i))}</small>
                  </li>
                );
              })}
            </ol>
          </div>
        )}
        <AreaTexto rotulo="Observações" rows={4} maxLength={20000} dica="Dores, contexto e próximos passos." {...campo('observacoes')} />
        {erro && !erro.dados?.campo && <Aviso>{erro.message}</Aviso>}
        <div className="modal-acoes">
          {!novo && (
            confirmar ? (
              <Botao type="button" variante="perigo" icone={Trash2} onClick={() => aoExcluir(lead)}>Clique de novo para excluir</Botao>
            ) : (
              <Botao type="button" variante="contorno" icone={Trash2} onClick={() => setConfirmar(true)}>Excluir</Botao>
            )
          )}
          <span className="espaco" />
          <Botao type="button" variante="contorno" onClick={aoFechar}>Cancelar</Botao>
          <Botao type="submit" carregando={enviando}>{novo ? 'Criar' : 'Salvar'}</Botao>
        </div>
      </form>
      {!novo && <Historico contatos={contatos} aoEditar={aoEditarContato} aoExcluir={aoExcluirContato} />}
    </Modal>
  );
}

// ------------------------------------------------------------------ histórico
export function Historico({ contatos = [], limite = 60, aoEditar, aoExcluir }) {
  const [editando, setEditando] = useState(null);
  const [confirmar, setConfirmar] = useState(null);
  const [tela, setTela] = useState(null);
  const lista = contatos.slice(0, limite);
  return (
    <section className="crm-historico" aria-label="Histórico de contatos">
      <h3>Histórico</h3>
      {!lista.length && <p className="mudo">Nenhum contato registrado ainda.</p>}
      <ol>
        {lista.map((c) =>
          editando?.id === c.id ? (
            <li key={c.id} className="editando">
              <EditarContato contato={c} aoCancelar={() => setEditando(null)} aoSalvar={async (dados) => { await aoEditar(c, dados); setEditando(null); }} />
            </li>
          ) : (
            <li key={c.id} className={c.sistema ? 'sistema' : ''}>
              <span className="crm-hist-cabeca">
                <b>{R.dataBr(c.dia)}</b>
                {c.resposta && <span className={`crm-etiqueta tom-${c.resposta === 'espera' ? 'vermelho' : c.resposta === 'ok' ? 'verde' : 'neutro'}`}>{c.resposta === 'nao' ? 'não respondeu' : c.resposta === 'ok' ? 'respondeu' : 'precisa retornar'}</span>}
                {!c.sistema && <Pessoa id={c.por} />}
                {c.editado_em && <small className="mudo">editado</small>}
                {!c.sistema && aoEditar && (
                  <span className="crm-hist-acoes">
                    <button type="button" className="botao-icone" aria-label="Editar contato" onClick={() => setEditando(c)}><Pencil size={14} /></button>
                    {confirmar === c.id ? (
                      <button type="button" className="crm-confirmar" onClick={() => aoExcluir(c)}>Excluir?</button>
                    ) : (
                      <button type="button" className="botao-icone" aria-label="Excluir contato" onClick={() => setConfirmar(c.id)}><Trash2 size={14} /></button>
                    )}
                  </span>
                )}
              </span>
              <p>{c.texto}</p>
              {c.tem_print && (
                <button type="button" className="crm-miniatura" onClick={() => setTela(c.id)} aria-label="Ver print em tela cheia">
                  <img src={`/api/crm/contatos/${c.id}/print`} alt="Print da conversa" loading="lazy" />
                </button>
              )}
            </li>
          )
        )}
      </ol>
      {tela && (
        <div className="crm-tela-cheia" role="dialog" aria-label="Print da conversa" onClick={() => setTela(null)}>
          <button type="button" className="crm-tela-fechar" aria-label="Fechar" onClick={() => setTela(null)}><X size={22} /></button>
          <img src={`/api/crm/contatos/${tela}/print`} alt="Print da conversa" />
        </div>
      )}
    </section>
  );
}

function EditarContato({ contato, aoCancelar, aoSalvar }) {
  const [f, setF] = useState({ dia: contato.dia, por: contato.por, texto: contato.texto, resposta: contato.resposta || 'nao' });
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  const campo = (k) => ({ value: f[k], onChange: (e) => setF({ ...f, [k]: e.target.value }) });
  return (
    <div className="form">
      <div className="form-grade">
        <Campo rotulo="Dia" tipo="date" max={R.hoje()} {...campo('dia')} />
        <Seletor rotulo="Quem falou" opcoes={OP_RESP} {...campo('por')} />
        <Seletor rotulo="Resposta" opcoes={Object.entries(R.RESPOSTAS).map(([valor, rotulo]) => ({ valor, rotulo }))} {...campo('resposta')} />
      </div>
      <AreaTexto rotulo="Texto" rows={3} maxLength={5000} {...campo('texto')} />
      <Aviso>{erro}</Aviso>
      <div className="linha-botoes">
        <Botao type="button" variante="contorno" onClick={aoCancelar}>Cancelar</Botao>
        <Botao type="button" icone={Check} carregando={enviando} onClick={async () => {
          setEnviando(true);
          try { await aoSalvar(f); } catch (x) { setErro(x.message); setEnviando(false); }
        }}>Salvar</Botao>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ registrar contato
const ATALHOS_DATA = [['Amanhã', 1], ['3 dias', 3], ['1 semana', 7], ['15 dias', 15], ['1 mês', 30]];

export function RegistrarContato({ lead, eu, aoFechar, aoSalvar }) {
  const dia = R.hoje();
  const [f, setF] = useState({ texto: '', dia, por: eu || lead.responsavel || 'equipe', etapa: lead.etapa, resposta: 'nao' });
  const [proximo, setProximo] = useState(undefined); // undefined = o que a cadência decidir; null = sem próximo passo
  const [print, setPrint] = useState(null);
  const [erro, setErro] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const campo = (k) => ({ value: f[k], onChange: (e) => setF({ ...f, [k]: e.target.value }) });
  const dados = { dia: f.dia, resposta: f.resposta, etapa: f.etapa, ...(proximo !== undefined ? { proximo_followup: proximo } : {}) };
  const sugerido = useMemo(() => ({ ...lead, ...R.registrarContato(lead, { ...dados, proximo_followup: undefined }).campos }).proximo_followup, [lead, f.dia, f.resposta, f.etapa]); // eslint-disable-line react-hooks/exhaustive-deps
  const previa = R.previaContato(lead, dados);

  useEffect(() => {
    const colar = (e) => {
      const item = [...(e.clipboardData?.items || [])].find((i) => i.type.startsWith('image/'));
      if (item) {
        e.preventDefault();
        setPrint(item.getAsFile());
      }
    };
    window.addEventListener('paste', colar);
    return () => window.removeEventListener('paste', colar);
  }, []);
  const urlPrint = useMemo(() => (print ? URL.createObjectURL(print) : null), [print]);
  useEffect(() => () => urlPrint && URL.revokeObjectURL(urlPrint), [urlPrint]);

  async function salvar(e) {
    e.preventDefault();
    setErro(null);
    setEnviando(true);
    try {
      const imagem = print ? await reduzirImagem(print) : null;
      await aoSalvar(lead, { ...f, ...(proximo !== undefined ? { proximo_followup: proximo } : {}) }, imagem, Boolean(print) && !imagem);
    } catch (falha) {
      setErro(falha);
      setEnviando(false);
    }
  }

  return (
    <Modal titulo="Registrar *contato*." texto={R.nomeLead(lead)} aoFechar={aoFechar} largo>
      <form className="form crm-form" onSubmit={salvar} noValidate>
        <AreaTexto rotulo="O que aconteceu *" rows={3} maxLength={5000} data-autofoco erro={erro?.dados?.campo === 'texto' ? erro.message : undefined} {...campo('texto')} />
        <div className="form-grade">
          <Campo rotulo="Dia do contato" tipo="date" max={dia} erro={erro?.dados?.campo === 'dia' ? erro.message : undefined} {...campo('dia')} />
          <Seletor rotulo="Quem falou" opcoes={OP_RESP} {...campo('por')} />
          <Seletor rotulo="Etapa agora" opcoes={OP_ETAPAS} {...campo('etapa')} />
        </div>
        <fieldset className="crm-respostas">
          <legend>O lead respondeu?</legend>
          {Object.entries(R.RESPOSTAS).map(([valor, rotulo]) => (
            <label key={valor} className={f.resposta === valor ? 'marcado' : ''}>
              <input type="radio" name="resposta" value={valor} checked={f.resposta === valor} onChange={() => setF({ ...f, resposta: valor })} />
              {rotulo}
            </label>
          ))}
        </fieldset>
        {f.resposta !== 'espera' && (
          <div className="crm-proximo">
            <Campo rotulo="Próximo follow-up" tipo="date" value={proximo === undefined ? sugerido || '' : proximo || ''} onChange={(e) => setProximo(e.target.value || null)} />
            <div className="pilulas">
              {ATALHOS_DATA.map(([rotulo, n]) => (
                <button key={rotulo} type="button" className="pilula" aria-pressed={proximo === R.diaUtil(R.somarDias(dia, n))} onClick={() => setProximo(R.diaUtil(R.somarDias(dia, n)))}>{rotulo}</button>
              ))}
              <button type="button" className="pilula" aria-pressed={proximo === null} onClick={() => setProximo(null)}>Sem próximo passo</button>
            </div>
          </div>
        )}
        <div className="crm-print">
          <label className="zona-arquivo">
            <input type="file" accept="image/*" onChange={(e) => setPrint(e.target.files?.[0] || null)} />
            <ImagePlus size={20} aria-hidden="true" />
            <span><b>{print ? 'Print anexado' : 'Print da conversa (opcional)'}</b><small>Cole com Ctrl+V ou escolha uma imagem.</small></span>
          </label>
          {urlPrint && (
            <span className="crm-print-previa">
              <img src={urlPrint} alt="Prévia do print" />
              <button type="button" className="botao-icone" aria-label="Remover print" onClick={() => setPrint(null)}><X size={14} /></button>
            </span>
          )}
        </div>
        <p className="crm-previa" aria-live="polite">{previa}</p>
        {erro && !erro.dados?.campo && <Aviso>{erro.message}</Aviso>}
        <div className="modal-acoes">
          <span className="espaco" />
          <Botao type="button" variante="contorno" onClick={aoFechar}>Cancelar</Botao>
          <Botao type="submit" carregando={enviando}>Registrar</Botao>
        </div>
      </form>
    </Modal>
  );
}

// ------------------------------------------------------------------ cliente no CS
export function FichaCs({ lead, contatos, dia, aoFechar, aoSalvar, aoRegistrar, aoAbrirLead }) {
  const inicial = useMemo(
    () => ({
      cs_servico: lead.cs_servico || 'outro', cs_plano: lead.cs_plano || '', valor_mensal: lead.valor_mensal ?? '', cs_valor_proposto: lead.cs_valor_proposto ?? '',
      cs_inicio: lead.cs_inicio || '', cs_renovacao: lead.cs_renovacao || '', responsavel: lead.responsavel, cs_ultima_indicacao: lead.cs_ultima_indicacao || '',
      cs_proximo_passo: lead.cs_proximo_passo || '', cs_proximo_passo_em: lead.cs_proximo_passo_em || '', cs_pausado: Boolean(lead.cs_pausado),
    }),
    [lead]
  );
  const [f, setF] = useState(inicial);
  const [mes, setMes] = useState(dia.slice(0, 7));
  // Checklists respondem na hora; a gravação vem logo atrás
  const [impl, setImpl] = useState(lead.cs_implantacao || {});
  const [ciclo, setCiclo] = useState(lead.cs_ciclo || {});
  useEffect(() => {
    setImpl(lead.cs_implantacao || {});
    setCiclo(lead.cs_ciclo || {});
  }, [lead]);
  const [acao, setAcao] = useState(null); // 'renovado' | 'upgrade' | 'churn' | outra etapa
  const [erro, setErro] = useState(null);
  const [enviando, setEnviando] = useState(false);
  useEffect(() => setF(inicial), [inicial]);
  const campo = (k) => ({ value: f[k] ?? '', onChange: (e) => setF({ ...f, [k]: e.target.value }) });
  const visivel = R.csEtapaVisivel(lead, dia);

  async function salvarCampos(extra = {}) {
    setErro(null);
    setEnviando(true);
    try {
      const campos = { ...diferenca(inicial, f), ...extra.campos };
      if (!Object.keys(campos).length && !extra.nota) return;
      await aoSalvar(lead, campos, extra.nota);
    } catch (falha) {
      setErro(falha);
    } finally {
      setEnviando(false);
    }
  }

  // Marcar uma etapa guarda também o que já foi digitado no formulário
  const marcar = (tipo, chave, valor) => {
    if (tipo === 'implantacao') {
      const novo = { ...impl, [chave]: { ...(impl[chave] || {}), ...valor } };
      setImpl(novo);
      return salvarCampos({ campos: { cs_implantacao: novo } });
    }
    const novo = { ...ciclo, [mes]: { ...(ciclo[mes] || {}), [chave]: { ...(ciclo[mes]?.[chave] || {}), ...valor } } };
    setCiclo(novo);
    return salvarCampos({ campos: { cs_ciclo: novo } });
  };
  const etapasCiclo = R.CICLO[lead.cs_servico || 'outro'];

  return (
    <Modal titulo={`${R.nomeLead(lead)}.`} texto={`${R.CS_ETAPA[visivel]?.nome || ''} · ${R.CS_SERVICOS[lead.cs_servico] || 'Serviço a definir'}`} aoFechar={aoFechar} largo>
      <div className="crm-ficha-topo">
        <Atalhos lead={lead} />
        <Etiqueta dado={R.etiquetaRenovacao(lead, dia)} />
        {lead.cs_etapa === 'onboarding' && lead.cs_inicio && (
          <span className={`crm-etiqueta ${R.diferencaDias(lead.cs_inicio, dia) + 1 > 30 ? 'tom-vermelho' : 'tom-neutro'}`}>dia {R.diferencaDias(lead.cs_inicio, dia) + 1} de 30</span>
        )}
        <span className="espaco" />
        <Botao type="button" variante="contorno" onClick={() => aoRegistrar(lead)}>Registrar contato</Botao>
        <Botao type="button" variante="contorno" onClick={() => aoAbrirLead(lead)}>Ficha de vendas</Botao>
      </div>

      <div className="crm-mover-cs">
        <span className="rotulo-range">Etapa no CS</span>
        <div className="pilulas">
          {R.CS_ETAPAS.filter((e) => !e.calculada).map((e) => (
            <button key={e.id} type="button" className="pilula" aria-pressed={lead.cs_etapa === e.id} onClick={() => (lead.cs_etapa === e.id ? null : ['renovado', 'upgrade', 'churn'].includes(e.id) ? setAcao(e.id) : salvarCampos({ campos: { cs_etapa: e.id } }))}>
              {e.nome}
            </button>
          ))}
        </div>
      </div>

      {acao && <FormRenovacao lead={lead} acao={acao} dia={dia} aoCancelar={() => setAcao(null)} aoConfirmar={async (campos, nota) => { await aoSalvar(lead, campos, nota); setAcao(null); }} />}

      <form className="form crm-form" onSubmit={(e) => { e.preventDefault(); salvarCampos(); }} noValidate>
        <div className="form-grade">
          <Seletor rotulo="Serviço" opcoes={Object.entries(R.CS_SERVICOS).map(([valor, rotulo]) => ({ valor, rotulo }))} {...campo('cs_servico')} />
          <Campo rotulo="Plano" maxLength={100} {...campo('cs_plano')} />
          <Campo rotulo="Valor atual (R$)" inputMode="decimal" {...campo('valor_mensal')} />
          <Campo rotulo="Valor proposto (R$)" inputMode="decimal" {...campo('cs_valor_proposto')} />
          <Campo rotulo="Início do contrato" tipo="date" {...campo('cs_inicio')} />
          <Campo rotulo="Data de renovação" tipo="date" {...campo('cs_renovacao')} />
          <Seletor rotulo="Responsável" opcoes={OP_RESP} {...campo('responsavel')} />
          <Campo rotulo="Última indicação pedida" tipo="date" {...campo('cs_ultima_indicacao')} />
          <Campo rotulo="Próximo passo" maxLength={300} {...campo('cs_proximo_passo')} />
          <Campo rotulo="Data do próximo passo" tipo="date" {...campo('cs_proximo_passo_em')} />
        </div>
        <label className="crm-check">
          <input type="checkbox" checked={f.cs_pausado} onChange={(e) => setF({ ...f, cs_pausado: e.target.checked })} /> Cliente pausado
        </label>
        {lead.cs_motivo_churn && <p className="mudo">Motivo do churn: {R.MOTIVOS_CHURN[lead.cs_motivo_churn]}{lead.cs_churn_em ? ` · ${R.dataBr(lead.cs_churn_em)}` : ''}</p>}
        {erro && <Aviso>{erro.message}</Aviso>}
        <div className="modal-acoes">
          <span className="espaco" />
          <Botao type="submit" carregando={enviando}>Salvar ficha</Botao>
        </div>
      </form>

      <section className="crm-checklist" aria-label="Implantação">
        <h3>Implantação <small>prazos em dias úteis</small></h3>
        <ol>
          {R.IMPLANTACAO.map((passo) => {
            const reg = impl[passo.id] || {};
            const sugestao = R.prazoImplantacao(lead, passo);
            return <ItemChecklist key={passo.id} nome={passo.nome} registro={reg} sugestao={sugestao} dia={dia} aoMarcar={(v) => marcar('implantacao', passo.id, v)} />;
          })}
        </ol>
      </section>

      <section className="crm-checklist" aria-label="Ciclo do mês">
        <h3>
          Ciclo de {R.nomeMes(mes)}
          <span className="crm-meses">
            <button type="button" className="botao-icone" aria-label="Mês anterior" onClick={() => setMes(R.somarMeses(`${mes}-01`, -1).slice(0, 7))}>‹</button>
            <button type="button" className="botao-icone" aria-label="Próximo mês" onClick={() => setMes(R.somarMeses(`${mes}-01`, 1).slice(0, 7))}>›</button>
          </span>
        </h3>
        <ol>
          {etapasCiclo.map((nome, i) => {
            const chave = R.chaveEtapa(nome);
            const reg = ciclo[mes]?.[chave] || {};
            return <ItemChecklist key={chave} nome={nome} registro={reg} sugestao={R.prazoCiclo(mes, i, etapasCiclo.length)} dia={dia} inicio={lead.cs_inicio} aoMarcar={(v) => marcar('ciclo', chave, v)} />;
          })}
        </ol>
      </section>

      <Historico contatos={contatos} limite={8} />
    </Modal>
  );
}

function ItemChecklist({ nome, registro, sugestao, dia, inicio, aoMarcar }) {
  const prazo = registro.prazo || sugestao;
  const vencida = !registro.feito && prazo && prazo < dia && (!inicio || prazo >= inicio);
  return (
    <li className={`${registro.feito ? 'feito' : ''} ${vencida ? 'vencida' : ''}`}>
      <label>
        <input type="checkbox" checked={Boolean(registro.feito)} onChange={(e) => aoMarcar({ feito: e.target.checked, data: e.target.checked ? R.hoje() : null, prazo: registro.prazo || sugestao })} />
        <span>{nome}</span>
      </label>
      <input
        type="date"
        className={registro.prazo ? '' : 'sugerido'}
        value={prazo || ''}
        aria-label={`Prazo de ${nome}`}
        onChange={(e) => aoMarcar({ prazo: e.target.value || null })}
      />
    </li>
  );
}

function FormRenovacao({ lead, acao, dia, aoCancelar, aoConfirmar }) {
  const churn = acao === 'churn';
  const [f, setF] = useState({ cs_renovacao: R.somarMeses(lead.cs_renovacao && lead.cs_renovacao > dia ? lead.cs_renovacao : dia, 6), valor_mensal: lead.cs_valor_proposto || lead.valor_mensal || '', cs_motivo_churn: '', nota: '' });
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  const campo = (k) => ({ value: f[k], onChange: (e) => setF({ ...f, [k]: e.target.value }) });
  async function confirmar() {
    setErro('');
    if (churn && !f.cs_motivo_churn) return setErro('Escolha o motivo do churn.');
    setEnviando(true);
    try {
      const campos = churn ? { cs_etapa: 'churn', cs_motivo_churn: f.cs_motivo_churn } : { cs_etapa: acao, cs_renovacao: f.cs_renovacao, valor_mensal: f.valor_mensal };
      await aoConfirmar(campos, f.nota || undefined);
    } catch (x) {
      setErro(x.message);
      setEnviando(false);
    }
  }
  return (
    <div className="crm-renovacao">
      <h3>{churn ? 'Churn' : acao === 'upgrade' ? 'Upgrade ou reajuste' : 'Renovação'}</h3>
      <div className="form-grade">
        {churn ? (
          <Seletor rotulo="Motivo *" opcoes={opcoes(Object.entries(R.MOTIVOS_CHURN).map(([valor, rotulo]) => ({ valor, rotulo })), 'Escolha')} {...campo('cs_motivo_churn')} />
        ) : (
          <>
            <Campo rotulo="Nova data de renovação" tipo="date" {...campo('cs_renovacao')} />
            <Campo rotulo="Valor a partir de agora (R$)" inputMode="decimal" {...campo('valor_mensal')} />
          </>
        )}
      </div>
      <AreaTexto rotulo="Observação" rows={2} maxLength={2000} {...campo('nota')} />
      <Aviso>{erro}</Aviso>
      <div className="linha-botoes">
        <Botao type="button" variante="contorno" onClick={aoCancelar}>Cancelar</Botao>
        <Botao type="button" variante={churn ? 'perigo' : 'cheio'} carregando={enviando} onClick={confirmar}>Confirmar</Botao>
      </div>
    </div>
  );
}
