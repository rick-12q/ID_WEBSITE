// Estratégias: Brandbook e Diagnóstico ID.
// Admin: cola o HTML gerado pela IA, pré-visualiza (isolado), salva rascunho, publica, consulta versões.
// Cliente: vê só o que foi publicado, no visualizador isolado.
import { ArrowLeft, BookOpen, Check, Copy, Eye, EyeOff, FileSearch, History, RotateCcw, Save, Send } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api, qs } from '../api.js';
import Visualizador from '../Visualizador.jsx';
import { PROMPT_BRANDBOOK, PROMPT_DIAGNOSTICO } from '../prompts.js';
import { AreaTexto, Aviso, Botao, Carregando, Confirmar, ErroCarga, Modal, Rotulo, Selo, Vazio, dataHora, useApi } from '../ui.jsx';

export const TIPOS = {
  brandbook: { nome: 'Brandbook', icone: BookOpen, texto: 'A identidade da marca: essência, logo, cores, tipografia e tom de voz.' },
  diagnostico: { nome: 'Diagnóstico ID', icone: FileSearch, texto: 'Leitura estratégica do momento da marca, com recomendações e plano de ação.' },
};
const LIMITE = 1024 * 1024;

export default function Estrategias({ clienteId, admin, cliente }) {
  const [aberto, setAberto] = useState(null);
  const { dados, erro, carregando, recarregar } = useApi(`estrategias${qs({ cliente: admin ? clienteId : undefined })}`);

  if (aberto) {
    return admin ? (
      <EditorEstrategia clienteId={clienteId} tipo={aberto} aoVoltar={() => { setAberto(null); recarregar(); }} />
    ) : (
      <LeituraEstrategia tipo={aberto} aoVoltar={() => setAberto(null)} />
    );
  }
  if (erro) return <ErroCarga erro={erro} aoTentar={recarregar} />;
  if (carregando && !dados) return <Carregando />;

  const lista = dados.estrategias;
  if (!admin && !lista.length) {
    return <Vazio icone={BookOpen} titulo="Em preparação." texto="Quando a equipe da ID publicar seu Brandbook ou Diagnóstico, ele aparece aqui." />;
  }
  const estilo = cliente?.cor_primaria ? { '--cor-cliente': cliente.cor_primaria, '--cor-cliente-2': cliente.cor_secundaria || cliente.cor_primaria } : undefined;
  return (
    <div className="estrategias" style={estilo}>
      {(admin ? lista : lista).map((e) => {
        const t = TIPOS[e.tipo];
        return (
          <button key={e.tipo} type="button" className="card-estrategia" onClick={() => setAberto(e.tipo)}>
            <span className="card-estrategia-faixa" aria-hidden="true" />
            <t.icone size={26} aria-hidden="true" />
            <span className="card-estrategia-nome">{t.nome}</span>
            <span className="card-estrategia-texto">{t.texto}</span>
            <span className="card-estrategia-selos">
              {e.publicado || !admin ? <Selo tom="ok" icone={Check}>Publicado {e.publicado_em ? `em ${dataHora(e.publicado_em)}` : ''}</Selo> : <Selo>Não publicado</Selo>}
              {admin && e.rascunho_pendente && <Selo tom="aviso">Rascunho com alterações</Selo>}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function LeituraEstrategia({ tipo, aoVoltar }) {
  const { dados, erro, carregando, recarregar } = useApi(`estrategias/${tipo}/html`);
  return (
    <div className="modulo">
      <button type="button" className="voltar" onClick={aoVoltar}>
        <ArrowLeft size={16} aria-hidden="true" /> Estratégias
      </button>
      <h2 className="secao-titulo">{TIPOS[tipo].nome}</h2>
      {erro && <ErroCarga erro={erro} aoTentar={recarregar} />}
      {carregando && !dados && <Carregando />}
      {dados && <Visualizador html={dados.html} titulo={TIPOS[tipo].nome} />}
    </div>
  );
}

function EditorEstrategia({ clienteId, tipo, aoVoltar }) {
  const resumo = useApi(`estrategias${qs({ cliente: clienteId })}`);
  const rascunho = useApi(`estrategias/${tipo}/html${qs({ cliente: clienteId, fonte: 'rascunho' })}`);
  const [html, setHtml] = useState('');
  const [carregado, setCarregado] = useState(false);
  const [previa, setPrevia] = useState(null);
  const [mensagem, setMensagem] = useState(null);
  const [ocupado, setOcupado] = useState('');
  const [confirmar, setConfirmar] = useState(null);
  const [versoes, setVersoes] = useState(false);
  const info = resumo.dados?.estrategias.find((e) => e.tipo === tipo);
  const bytes = new TextEncoder().encode(html).byteLength;

  useEffect(() => {
    if (carregado) return;
    if (rascunho.dados) {
      setHtml(rascunho.dados.html);
      setCarregado(true);
    } else if (rascunho.erro) setCarregado(true);
  }, [rascunho.dados, rascunho.erro, carregado]);

  async function acao(nome, fn, sucesso) {
    setMensagem(null);
    setOcupado(nome);
    try {
      await fn();
      setMensagem({ tipo: 'ok', texto: sucesso });
      resumo.recarregar();
    } catch (f) {
      setMensagem({ tipo: 'erro', texto: f.message });
    } finally {
      setOcupado('');
    }
  }
  const salvar = () => acao('salvar', () => api(`estrategias/${tipo}/rascunho`, { metodo: 'POST', corpo: { cliente_id: clienteId, html } }), 'Rascunho salvo. O cliente ainda não vê.');

  return (
    <div className="modulo">
      <button type="button" className="voltar" onClick={aoVoltar}>
        <ArrowLeft size={16} aria-hidden="true" /> Estratégias
      </button>
      <div className="cabeca-editor">
        <div>
          <Rotulo>Estratégia</Rotulo>
          <h2 className="secao-titulo sem-margem">{TIPOS[tipo].nome}</h2>
        </div>
        <div className="linha-botoes">
          {info?.publicado ? <Selo tom="ok" icone={Check}>Publicado em {dataHora(info.publicado_em)}</Selo> : <Selo>Não publicado</Selo>}
          {info?.rascunho_pendente && <Selo tom="aviso">Rascunho ainda não publicado</Selo>}
        </div>
      </div>

      {!carregado ? (
        <Carregando />
      ) : (
        <>
          <AreaTexto
            rotulo="HTML gerado pela IA"
            className="area-codigo"
            spellCheck={false}
            value={html}
            onChange={(e) => setHtml(e.target.value)}
            dica={`${(bytes / 1024).toFixed(0)} KB de ${LIMITE / 1024} KB · Scripts e códigos inseguros são removidos na exibição.`}
            erro={bytes > LIMITE ? 'Passou de 1 MB. Peça à IA uma versão mais enxuta (sem imagens embutidas grandes).' : undefined}
          />
          {mensagem && <Aviso tipo={mensagem.tipo}>{mensagem.texto}</Aviso>}
          <div className="linha-botoes barra-editor">
            <Botao variante="contorno" icone={Eye} disabled={!html.trim()} onClick={() => setPrevia(html)}>Pré-visualizar</Botao>
            <Botao variante="contorno" icone={Save} carregando={ocupado === 'salvar'} disabled={!html.trim() || bytes > LIMITE} onClick={salvar}>Salvar rascunho</Botao>
            <Botao icone={Send} carregando={ocupado === 'publicar'} disabled={!info?.tem_rascunho && !html.trim()} onClick={() => setConfirmar('publicar')}>Publicar para o cliente</Botao>
            {info?.publicado && <Botao variante="contorno" icone={EyeOff} onClick={() => setConfirmar('despublicar')}>Tirar do ar</Botao>}
            <Botao variante="contorno" icone={History} onClick={() => setVersoes(true)}>Versões</Botao>
          </div>
        </>
      )}

      {previa !== null && (
        <Modal titulo="Pré-*visualização*." texto="Exatamente como o cliente vai ver (scripts removidos, ambiente isolado)." aoFechar={() => setPrevia(null)} largo>
          <Visualizador html={previa} titulo={`Prévia: ${TIPOS[tipo].nome}`} altura="70vh" />
        </Modal>
      )}
      {confirmar === 'publicar' && (
        <Confirmar
          titulo="Publicar para o *cliente*?"
          texto="O que está no editor é salvo e passa a ser a versão que o cliente vê. A versão anterior fica guardada no histórico."
          rotuloConfirmar="Publicar"
          aoConfirmar={async () => {
            if (html.trim()) await api(`estrategias/${tipo}/rascunho`, { metodo: 'POST', corpo: { cliente_id: clienteId, html } });
            await api(`estrategias/${tipo}/publicar`, { metodo: 'POST', corpo: { cliente_id: clienteId } });
            setMensagem({ tipo: 'ok', texto: 'Publicado. O cliente já pode ver.' });
            resumo.recarregar();
          }}
          aoFechar={() => setConfirmar(null)}
        />
      )}
      {confirmar === 'despublicar' && (
        <Confirmar
          titulo="Tirar do *ar*?"
          texto="O cliente deixa de ver este documento. Nada é apagado: dá para publicar de novo."
          rotuloConfirmar="Tirar do ar"
          perigo
          aoConfirmar={async () => {
            await api(`estrategias/${tipo}/despublicar`, { metodo: 'POST', corpo: { cliente_id: clienteId } });
            resumo.recarregar();
          }}
          aoFechar={() => setConfirmar(null)}
        />
      )}
      {versoes && (
        <Versoes
          clienteId={clienteId}
          tipo={tipo}
          aoFechar={() => setVersoes(false)}
          aoRestaurar={() => {
            setVersoes(false);
            setCarregado(false);
            rascunho.recarregar();
            resumo.recarregar();
            setMensagem({ tipo: 'ok', texto: 'Versão restaurada no rascunho. Revise e publique quando quiser.' });
          }}
        />
      )}
    </div>
  );
}

function Versoes({ clienteId, tipo, aoFechar, aoRestaurar }) {
  const { dados, erro, carregando } = useApi(`estrategias/${tipo}/versoes${qs({ cliente: clienteId })}`);
  const [restaurando, setRestaurando] = useState(null);
  const [erroAcao, setErroAcao] = useState('');
  return (
    <Modal titulo="Versões *publicadas*." texto="Restaurar copia a versão para o rascunho; a publicação continua sendo um passo seu." aoFechar={aoFechar}>
      {erro && <Aviso>{erro.message}</Aviso>}
      {carregando && <Carregando />}
      {dados && !dados.versoes.length && <p className="pagina-texto">Nenhuma publicação ainda.</p>}
      {dados && dados.versoes.length > 0 && (
        <ul className="lista-versoes">
          {dados.versoes.map((v, i) => (
            <li key={v.id}>
              <span>
                <strong>{dataHora(v.publicado_em)}</strong> · {v.autor} {i === 0 && <Selo tom="ok">mais recente</Selo>}
              </span>
              <Botao
                variante="contorno"
                icone={RotateCcw}
                carregando={restaurando === v.id}
                onClick={async () => {
                  setErroAcao('');
                  setRestaurando(v.id);
                  try {
                    await api(`estrategias/versoes/${v.id}/restaurar`, { metodo: 'POST' });
                    aoRestaurar();
                  } catch (f) {
                    setErroAcao(f.message);
                  } finally {
                    setRestaurando(null);
                  }
                }}
              >
                Restaurar
              </Botao>
            </li>
          ))}
        </ul>
      )}
      <Aviso>{erroAcao}</Aviso>
    </Modal>
  );
}

// ------------------------------------------------------------------ prompts e modelos (admin)
export function PromptsEModelos() {
  const [copiado, setCopiado] = useState('');
  const [erro, setErro] = useState('');
  const [previa, setPrevia] = useState(null);

  async function copiar(id, obterTexto) {
    setErro('');
    try {
      const texto = await obterTexto();
      await navigator.clipboard.writeText(texto);
      setCopiado(id);
      setTimeout(() => setCopiado(''), 2500);
    } catch {
      setErro('Não foi possível copiar. Confira a permissão da área de transferência do navegador.');
    }
  }
  const modeloDiagnostico = () => import('./../modelos/diagnostico-id.html?raw').then((m) => m.default);
  const referenciaBrandbook = () => import('./../modelos/brandbook-referencia.html?raw').then((m) => m.default);
  const itens = [
    { id: 'p-brandbook', titulo: 'Prompt · Brandbook', texto: 'Cole na IA junto com o HTML de referência do Brandbook ID e os dados do cliente.', obter: async () => PROMPT_BRANDBOOK },
    { id: 'r-brandbook', titulo: 'HTML de referência · Brandbook ID', texto: 'Estrutura e qualidade de referência. Não publique para clientes: é o Brandbook da própria ID.', obter: referenciaBrandbook, ver: referenciaBrandbook },
    { id: 'p-diagnostico', titulo: 'Prompt · Diagnóstico ID', texto: 'Cole na IA junto com o modelo HTML do Diagnóstico e as informações da equipe.', obter: async () => PROMPT_DIAGNOSTICO },
    { id: 'm-diagnostico', titulo: 'Modelo HTML · Diagnóstico ID', texto: 'Capa + 12 seções, com marcadores [ ] para preencher. Nada é inventado.', obter: modeloDiagnostico, ver: modeloDiagnostico },
  ];
  return (
    <section>
      <h2 className="secao-titulo">Prompts e modelos</h2>
      <p className="pagina-texto">Fluxo: copie o prompt e o modelo, cole na IA com as informações do cliente, copie o HTML gerado e cole no editor do cliente.</p>
      <div className="cartoes dois prompts">
        {itens.map((i) => (
          <article key={i.id} className="cartao">
            <h3 className="cartao-titulo">{i.titulo}</h3>
            <p>{i.texto}</p>
            <div className="linha-botoes">
              <Botao variante="contorno" icone={copiado === i.id ? Check : Copy} onClick={() => copiar(i.id, i.obter)}>{copiado === i.id ? 'Copiado' : 'Copiar'}</Botao>
              {i.ver && <Botao variante="contorno" icone={Eye} onClick={async () => setPrevia({ titulo: i.titulo, html: await i.ver() })}>Ver</Botao>}
            </div>
          </article>
        ))}
      </div>
      <Aviso>{erro}</Aviso>
      {previa && (
        <Modal titulo={previa.titulo} aoFechar={() => setPrevia(null)} largo>
          <Visualizador html={previa.html} titulo={previa.titulo} altura="70vh" />
        </Modal>
      )}
    </section>
  );
}
