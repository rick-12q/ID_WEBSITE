// Métricas do Instagram: entrada manual mensal pela equipe (nada inventado), gráfico, comparação e CSV.
import { ChartColumn, Check, Copy, Download, FileUp, Pencil, Plus, Sparkles, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { lerTexto } from '../arquivos.js';
import { PROMPT_METRICAS, lerMetricas } from '../metricasArquivo.js';
import { api, qs } from '../api.js';
import { Aviso, Botao, Campo, Carregando, Confirmar, ErroCarga, Modal, Seletor, Vazio, hojeISO, nomeDoMes, numero, useApi } from '../ui.jsx';

export const INDICADORES = [
  { id: 'seguidores', rotulo: 'Seguidores' },
  { id: 'alcance', rotulo: 'Alcance' },
  { id: 'impressoes', rotulo: 'Impressões' },
  { id: 'visualizacoes', rotulo: 'Visualizações' },
  { id: 'interacoes', rotulo: 'Interações' },
  { id: 'curtidas', rotulo: 'Curtidas' },
  { id: 'comentarios', rotulo: 'Comentários' },
  { id: 'compartilhamentos', rotulo: 'Compartilhamentos' },
  { id: 'salvamentos', rotulo: 'Salvamentos' },
];

function variacao(a, b) {
  if (a === null || a === undefined || b === null || b === undefined) return null;
  if (a === 0) return b === 0 ? 0 : null;
  return ((b - a) / a) * 100;
}
const pct = (x) => (x === null ? '—' : `${x > 0 ? '+' : ''}${x.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`);

export default function Metricas({ clienteId, admin }) {
  const { dados, erro, carregando, recarregar } = useApi(`metricas${qs({ cliente: admin ? clienteId : undefined })}`);
  const [indicador, setIndicador] = useState('seguidores');
  const [editando, setEditando] = useState(null);
  const [excluir, setExcluir] = useState(null);
  const [importando, setImportando] = useState(false);
  const lista = dados?.metricas || [];
  const meses = lista.map((m) => m.mes);
  const [a, setA] = useState('');
  const [b, setB] = useState('');
  const mesA = a || meses[meses.length - 2] || '';
  const mesB = b || meses[meses.length - 1] || '';
  const regA = lista.find((m) => m.mes === mesA);
  const regB = lista.find((m) => m.mes === mesB);

  function exportarCsv() {
    const cab = ['mes', ...INDICADORES.map((i) => i.id)];
    const linhas = lista.map((m) => [m.mes.slice(0, 7), ...INDICADORES.map((i) => m[i.id] ?? '')].join(';'));
    const blob = new Blob(['\ufeff' + [cab.join(';'), ...linhas].join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const el = document.createElement('a');
    el.href = url;
    el.download = 'metricas.csv';
    el.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <div className="modulo">
      <div className="barra-modulo">
        <p className="mudo">Números do Instagram lançados pela equipe ID, mês a mês, e conferidos antes de publicar.</p>
        <div className="linha-botoes">
          {lista.length > 0 && <Botao variante="contorno" icone={Download} onClick={exportarCsv}>CSV</Botao>}
          {admin && <Botao variante="contorno" icone={FileUp} onClick={() => setImportando(true)}>Importar arquivo</Botao>}
          {admin && <Botao icone={Plus} onClick={() => setEditando({ mes: hojeISO().slice(0, 7) })}>Lançar mês</Botao>}
        </div>
      </div>
      {erro && <ErroCarga erro={erro} aoTentar={recarregar} />}
      {carregando && !dados && <Carregando />}
      {dados && !lista.length && <Vazio icone={ChartColumn} titulo="Sem métricas ainda." texto={admin ? 'Lance os números do primeiro mês.' : 'Quando a equipe lançar os números do mês, eles aparecem aqui.'} />}
      {lista.length > 0 && (
        <>
          <section className="cartao">
            <div className="barra-modulo">
              <h3 className="cartao-titulo">Evolução</h3>
              <Seletor rotulo="Indicador" opcoes={INDICADORES.map((i) => ({ valor: i.id, rotulo: i.rotulo }))} value={indicador} onChange={(e) => setIndicador(e.target.value)} />
            </div>
            <Grafico lista={lista} indicador={indicador} />
          </section>

          {lista.length > 1 && (
            <section className="cartao">
              <h3 className="cartao-titulo">Comparar períodos</h3>
              <div className="form-grade">
                <Seletor rotulo="De" opcoes={meses.map((m) => ({ valor: m, rotulo: nomeDoMes(m) }))} value={mesA} onChange={(e) => setA(e.target.value)} />
                <Seletor rotulo="Para" opcoes={meses.map((m) => ({ valor: m, rotulo: nomeDoMes(m) }))} value={mesB} onChange={(e) => setB(e.target.value)} />
              </div>
              <div className="tabela-rolagem">
                <table className="tabela">
                  <thead>
                    <tr><th>Indicador</th><th>{nomeDoMes(mesA)}</th><th>{nomeDoMes(mesB)}</th><th>Variação</th></tr>
                  </thead>
                  <tbody>
                    {INDICADORES.map((i) => {
                      const x = variacao(regA?.[i.id], regB?.[i.id]);
                      return (
                        <tr key={i.id}>
                          <td>{i.rotulo}</td>
                          <td>{numero(regA?.[i.id])}</td>
                          <td>{numero(regB?.[i.id])}</td>
                          <td className={x > 0 ? 'positivo' : x < 0 ? 'negativo' : ''}>{pct(x)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          <section className="cartao">
            <h3 className="cartao-titulo">Todos os meses</h3>
            <div className="tabela-rolagem">
              <table className="tabela">
                <thead>
                  <tr><th>Mês</th>{INDICADORES.map((i) => <th key={i.id}>{i.rotulo}</th>)}{admin && <th><span className="sr">Ações</span></th>}</tr>
                </thead>
                <tbody>
                  {[...lista].reverse().map((m) => (
                    <tr key={m.id}>
                      <td>{nomeDoMes(m.mes)}</td>
                      {INDICADORES.map((i) => <td key={i.id}>{numero(m[i.id])}</td>)}
                      {admin && (
                        <td className="acoes-linha">
                          <button type="button" className="botao-icone" aria-label={`Editar ${nomeDoMes(m.mes)}`} onClick={() => setEditando({ ...m, mes: m.mes.slice(0, 7) })}><Pencil size={15} /></button>
                          <button type="button" className="botao-icone" aria-label={`Excluir ${nomeDoMes(m.mes)}`} onClick={() => setExcluir(m)}><Trash2 size={15} /></button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
      {importando && (
        <ImportarMetricas
          aoFechar={() => setImportando(false)}
          aoLer={({ mes, valores, nome }) => {
            setImportando(false);
            const existente = lista.find((m) => m.mes.slice(0, 7) === mes) || {};
            setEditando({ ...existente, ...valores, mes: mes || hojeISO().slice(0, 7), importado: { nome, campos: Object.keys(valores), semMes: !mes } });
          }}
        />
      )}
      {editando && <FormMetricas clienteId={clienteId} registro={editando} aoFechar={() => setEditando(null)} aoSalvar={() => { setEditando(null); recarregar(); }} />}
      {excluir && (
        <Confirmar titulo="Excluir *mês*?" texto={`Os números de ${nomeDoMes(excluir.mes)} serão removidos.`} rotuloConfirmar="Excluir" perigo
          aoConfirmar={async () => { await api(`metricas/${excluir.id}/excluir`, { metodo: 'POST' }); recarregar(); }}
          aoFechar={() => setExcluir(null)} />
      )}
    </div>
  );
}

// Gráfico de linha em SVG puro (sem biblioteca, sem rede).
function Grafico({ lista, indicador }) {
  const pontos = useMemo(() => lista.filter((m) => m[indicador] !== null && m[indicador] !== undefined).map((m) => ({ mes: m.mes, v: Number(m[indicador]) })), [lista, indicador]);
  if (!pontos.length) return <p className="mudo">Sem valores para este indicador.</p>;
  const L = 720, A = 260, m = { e: 64, d: 20, t: 20, b: 40 };
  const max = Math.max(...pontos.map((p) => p.v));
  const min = Math.min(...pontos.map((p) => p.v));
  const topo = max === min ? max + 1 : max + (max - min) * 0.1;
  const base = max === min ? Math.max(0, min - 1) : Math.max(0, min - (max - min) * 0.1);
  const x = (i) => m.e + (pontos.length === 1 ? (L - m.e - m.d) / 2 : (i * (L - m.e - m.d)) / (pontos.length - 1));
  const y = (v) => m.t + (A - m.t - m.b) * (1 - (v - base) / (topo - base));
  const linhas = [0, 0.5, 1].map((f) => base + (topo - base) * f);
  const caminho = pontos.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.v).toFixed(1)}`).join(' ');
  const rotulo = INDICADORES.find((i) => i.id === indicador)?.rotulo;
  return (
    <svg className="grafico" viewBox={`0 0 ${L} ${A}`} role="img" aria-label={`${rotulo} por mês: ${pontos.map((p) => `${nomeDoMes(p.mes)} ${numero(p.v)}`).join(', ')}`}>
      {linhas.map((v) => (
        <g key={v}>
          <line x1={m.e} x2={L - m.d} y1={y(v)} y2={y(v)} className="grafico-grade" />
          <text x={m.e - 8} y={y(v) + 4} textAnchor="end" className="grafico-eixo">{Math.round(v).toLocaleString('pt-BR', { notation: 'compact' })}</text>
        </g>
      ))}
      <path d={caminho} className="grafico-linha" />
      {pontos.map((p, i) => (
        <g key={p.mes}>
          <circle cx={x(i)} cy={y(p.v)} r="4.5" className="grafico-ponto"><title>{`${nomeDoMes(p.mes)}: ${numero(p.v)}`}</title></circle>
          <text x={x(i)} y={A - 14} textAnchor="middle" className="grafico-eixo">{p.mes.slice(5, 7)}/{p.mes.slice(2, 4)}</text>
        </g>
      ))}
    </svg>
  );
}

// Arquivo TXT/HTML/JSON que uma IA gerou a partir dos prints do Instagram → números no formulário.
function ImportarMetricas({ aoFechar, aoLer }) {
  const [erro, setErro] = useState('');
  const [lendo, setLendo] = useState(false);
  const [copiado, setCopiado] = useState(false);
  const [arrastando, setArrastando] = useState(false);
  async function usar(arquivo) {
    if (!arquivo) return;
    setErro('');
    if (arquivo.size > 2 * 1024 * 1024) return setErro('O arquivo pode ter no máximo 2 MB.');
    if (!/\.(txt|html?|md|json|csv)$/i.test(arquivo.name)) return setErro('Use um arquivo .txt, .html, .md ou .json.');
    setLendo(true);
    try {
      const r = lerMetricas(await lerTexto(arquivo));
      if (!r.encontrados.length) throw new Error('Não encontrei nenhum indicador neste arquivo. Gere de novo com o prompt abaixo.');
      aoLer({ ...r, nome: arquivo.name });
    } catch (f) {
      setErro(f.message);
    } finally {
      setLendo(false);
    }
  }
  async function copiar() {
    await navigator.clipboard?.writeText(PROMPT_METRICAS).catch(() => {});
    setCopiado(true);
    setTimeout(() => setCopiado(false), 1800);
  }
  return (
    <Modal titulo="Importar *métricas*." texto="Mande os prints do Instagram para uma IA com o prompt abaixo, salve a resposta como .txt ou .html e envie aqui. Os números entram no formulário para você conferir antes de salvar." aoFechar={aoFechar} largo>
      <div className="form">
        <label
          className={`zona-arquivo grande ${arrastando ? 'arrastando' : ''} ${lendo ? 'lendo' : ''}`}
          onDragOver={(e) => { e.preventDefault(); setArrastando(true); }}
          onDragLeave={() => setArrastando(false)}
          onDrop={(e) => { e.preventDefault(); setArrastando(false); usar(e.dataTransfer.files?.[0]); }}
        >
          <input type="file" accept=".txt,.html,.htm,.md,.json,.csv,text/plain,text/html" onChange={(e) => { usar(e.target.files?.[0]); e.target.value = ''; }} />
          <FileUp size={22} aria-hidden="true" />
          <span><b>{lendo ? 'Lendo…' : 'Escolha ou arraste o arquivo'}</b><small>TXT, HTML, MD ou JSON gerado pela IA.</small></span>
        </label>
        <Aviso>{erro}</Aviso>
        <details className="prompt-ia">
          <summary><Sparkles size={16} aria-hidden="true" /> Prompt para a IA</summary>
          <pre>{PROMPT_METRICAS}</pre>
          <Botao type="button" variante="contorno" icone={copiado ? Check : Copy} onClick={copiar}>{copiado ? 'Copiado' : 'Copiar prompt'}</Botao>
        </details>
      </div>
    </Modal>
  );
}

function FormMetricas({ clienteId, registro, aoFechar, aoSalvar }) {
  const importado = registro.importado;
  const [f, setF] = useState(() => {
    const base = { mes: registro.mes };
    for (const i of INDICADORES) base[i.id] = registro[i.id] ?? '';
    return base;
  });
  const [erro, setErro] = useState(null);
  const [enviando, setEnviando] = useState(false);
  async function salvar(e) {
    e.preventDefault();
    setErro(null);
    setEnviando(true);
    try {
      const corpo = { cliente_id: clienteId, mes: f.mes, origem: importado ? 'arquivo_ia' : 'manual' };
      for (const i of INDICADORES) corpo[i.id] = f[i.id] === '' ? null : Number(String(f[i.id]).replace(/\D/g, ''));
      await api('metricas', { metodo: 'POST', corpo });
      aoSalvar();
    } catch (falha) {
      setErro(falha);
    } finally {
      setEnviando(false);
    }
  }
  return (
    <Modal titulo="Métricas do *mês*." texto="Use os números do painel profissional do Instagram. Deixe em branco o que não tiver." aoFechar={aoFechar} largo>
      <form className="form" onSubmit={salvar} noValidate>
        {importado && (
          <Aviso tipo="info">
            {importado.campos.length} de {INDICADORES.length} indicadores vieram de “{importado.nome}”. Confira os campos marcados antes de salvar.
            {importado.semMes ? ' O arquivo não dizia o mês: confirme abaixo.' : ''}
          </Aviso>
        )}
        <Campo rotulo="Mês *" tipo="month" value={f.mes} onChange={(e) => setF({ ...f, mes: e.target.value })} />
        <div className="form-grade">
          {INDICADORES.map((i) => (
            <Campo key={i.id} className={importado?.campos.includes(i.id) ? 'importado' : undefined} rotulo={i.rotulo} inputMode="numeric" value={f[i.id]} onChange={(e) => setF({ ...f, [i.id]: e.target.value.replace(/[^\d.]/g, '') })} erro={erro?.dados?.campo === i.id ? erro.message : undefined} />
          ))}
        </div>
        {erro && !INDICADORES.some((i) => i.id === erro.dados?.campo) && <Aviso>{erro.message}</Aviso>}
        <div className="modal-acoes">
          <Botao type="button" variante="contorno" onClick={aoFechar}>Cancelar</Botao>
          <Botao type="submit" carregando={enviando}>Salvar</Botao>
        </div>
      </form>
    </Modal>
  );
}
