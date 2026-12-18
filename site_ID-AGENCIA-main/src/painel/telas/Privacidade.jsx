// LGPD: política (pública), aviso, preferências, solicitações do titular e exportação.
import { Download, FileText, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { AreaTexto, Aviso, Botao, Carregando, ErroCarga, Rotulo, Seletor, Selo, Titulo, dataHora, useApi } from '../ui.jsx';

const TIPOS = { acesso: 'Acesso / cópia dos dados', correcao: 'Correção de dados', exclusao: 'Exclusão de dados' };
const SITUACAO = { aberta: ['Aberta', 'pendente'], em_analise: ['Em análise', 'aviso'], concluida: ['Concluída', 'ok'] };

export function TextoPolitica() {
  return (
    <div className="texto-politica">
      <h2>Quem somos</h2>
      <p>O painel é operado pela ID Agência (controladora dos dados tratados aqui), para gestão dos projetos de posicionamento de marca dos seus clientes.</p>
      <h2>Quais dados tratamos</h2>
      <p>Só o necessário para prestar o serviço: nome e e-mail de quem acessa; dados de contato e identidade visual da empresa cliente; cronogramas, estratégias, conteúdos, roteiros, comentários, aprovações e métricas do Instagram informadas pela equipe; registros técnicos de segurança (tentativas de login, guardadas com o e-mail transformado em código irreversível, e o endereço IP por até 24 horas).</p>
      <h2>Para quê</h2>
      <p>Execução do contrato com o cliente (art. 7º, V, LGPD), segurança das contas e prevenção a fraudes (legítimo interesse, art. 7º, IX) e cumprimento de obrigações legais.</p>
      <h2>Cookies</h2>
      <p>Usamos um único cookie, essencial: o da sessão de login (HttpOnly, seguro, só deste site). Não usamos analytics, publicidade nem rastreadores. Vídeos do Google Drive só carregam quando você clica para assistir; nesse momento o Google recebe seu IP, conforme a política dele.</p>
      <h2>Com quem compartilhamos</h2>
      <p>Operadores de infraestrutura: Supabase (banco de dados e autenticação), Cloudflare (hospedagem) e Google Drive (vídeos). Não vendemos dados.</p>
      <h2>Por quanto tempo</h2>
      <p>Enquanto durar o contrato. Ao final, o cliente é arquivado (perde o acesso na hora) e a equipe exclui os dados em até 90 dias, salvo obrigação legal ou pedido de exportação. Tentativas de login deixam de valer após 24 horas. O histórico de aprovações é mantido enquanto o cliente existir, como prova do que foi aprovado.</p>
      <h2>Seus direitos</h2>
      <p>Confirmação, acesso, correção, anonimização, portabilidade, exclusão e informação sobre compartilhamento (art. 18). Peça pela área “Privacidade” do painel ou pelo e-mail de contato da ID. Respondemos em até 15 dias.</p>
    </div>
  );
}

export function PoliticaPublica() {
  return (
    <main className="pagina pagina-publica">
      <header className="pagina-topo">
        <Rotulo>ID Agência</Rotulo>
        <Titulo texto="Política de *privacidade*." />
        <p className="pagina-texto">Painel de clientes · versão 2026-12</p>
      </header>
      <TextoPolitica />
      <p><Link to="/entrar">Voltar para o login</Link></p>
    </main>
  );
}

export function PrivacidadeTitular() {
  const { dados, erro, carregando, recarregar } = useApi('privacidade');
  const [tipo, setTipo] = useState('acesso');
  const [descricao, setDescricao] = useState('');
  const [msg, setMsg] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const ultimo = (t) => dados?.consentimentos.find((c) => c.tipo === t);
  async function preferencia(t, aceito) {
    await api('privacidade/consentimento', { metodo: 'POST', corpo: { tipo: t, aceito } });
    recarregar();
  }
  async function solicitar(e) {
    e.preventDefault();
    setMsg(null);
    setEnviando(true);
    try {
      await api('privacidade/solicitacoes', { metodo: 'POST', corpo: { tipo, descricao } });
      setDescricao('');
      setMsg({ tipo: 'ok', texto: 'Solicitação enviada. A equipe responde por aqui.' });
      recarregar();
    } catch (f) {
      setMsg({ tipo: 'erro', texto: f.message });
    } finally {
      setEnviando(false);
    }
  }
  return (
    <div className="pagina">
      <header className="pagina-topo">
        <Rotulo>LGPD</Rotulo>
        <Titulo texto="Privacidade e *dados*." />
        <p className="pagina-texto">Seus dados, suas escolhas. <Link to="/politica-de-privacidade">Ler a política completa</Link>.</p>
      </header>
      {erro && <ErroCarga erro={erro} aoTentar={recarregar} />}
      {carregando && !dados && <Carregando />}
      {dados && (
        <section className="cartoes dois">
          <article className="cartao">
            <ShieldCheck size={22} aria-hidden="true" />
            <h2 className="cartao-titulo">Preferências</h2>
            <p><strong>Cookie de sessão:</strong> essencial, sempre ativo (sem ele não há login). Não usamos rastreadores.</p>
            <label className="preferencia">
              <input type="checkbox" checked={Boolean(ultimo('conteudo_terceiros')?.aceito)} onChange={(e) => preferencia('conteudo_terceiros', e.target.checked)} />
              <span>Lembrar que aceito carregar vídeos do Google Drive (o player continua pedindo um clique).</span>
            </label>
            <label className="preferencia">
              <input type="checkbox" checked={Boolean(ultimo('politica_privacidade')?.aceito)} onChange={(e) => preferencia('politica_privacidade', e.target.checked)} />
              <span>Li a política de privacidade (versão {dados.versao_politica}).</span>
            </label>
          </article>
          <article className="cartao">
            <Download size={22} aria-hidden="true" />
            <h2 className="cartao-titulo">Seus dados</h2>
            <p>Baixe uma cópia de tudo o que o painel guarda sobre a sua empresa (JSON).</p>
            <a className="botao botao-contorno" href="/api/exportar" download>Baixar meus dados</a>
          </article>
          <article className="cartao inteiro">
            <FileText size={22} aria-hidden="true" />
            <h2 className="cartao-titulo">Solicitar à ID</h2>
            <form className="form" onSubmit={solicitar}>
              <Seletor rotulo="Tipo" opcoes={Object.entries(TIPOS).map(([valor, rotulo]) => ({ valor, rotulo }))} value={tipo} onChange={(e) => setTipo(e.target.value)} />
              <AreaTexto rotulo="Descreva o pedido *" maxLength={2000} value={descricao} onChange={(e) => setDescricao(e.target.value)} />
              {msg && <Aviso tipo={msg.tipo}>{msg.texto}</Aviso>}
              <Botao type="submit" carregando={enviando} disabled={!descricao.trim()}>Enviar solicitação</Botao>
            </form>
            {dados.solicitacoes.length > 0 && (
              <ul className="lista-solicitacoes">
                {dados.solicitacoes.map((s) => (
                  <li key={s.id}>
                    <span><strong>{TIPOS[s.tipo]}</strong> · {dataHora(s.criado_em)} <Selo tom={SITUACAO[s.status][1]}>{SITUACAO[s.status][0]}</Selo></span>
                    <p className="texto-livre">{s.descricao}</p>
                    {s.resposta && <p className="resposta texto-livre"><strong>Resposta da ID:</strong> {s.resposta}</p>}
                  </li>
                ))}
              </ul>
            )}
          </article>
        </section>
      )}
    </div>
  );
}

export function SolicitacoesEquipe() {
  const { dados, erro, carregando, recarregar } = useApi('admin/solicitacoes');
  return (
    <div className="pagina">
      <header className="pagina-topo">
        <Rotulo>LGPD</Rotulo>
        <Titulo texto="Solicitações de *privacidade*." />
        <p className="pagina-texto">Pedidos de acesso, correção e exclusão dos titulares. Prazo de resposta: 15 dias.</p>
      </header>
      {erro && <ErroCarga erro={erro} aoTentar={recarregar} />}
      {carregando && !dados && <Carregando />}
      {dados && !dados.solicitacoes.length && <p className="pagina-texto">Nenhuma solicitação.</p>}
      <ul className="lista-solicitacoes">
        {dados?.solicitacoes.map((s) => <Solicitacao key={s.id} s={s} aoMudar={recarregar} />)}
      </ul>
    </div>
  );
}

function Solicitacao({ s, aoMudar }) {
  const [status, setStatus] = useState(s.status);
  const [resposta, setResposta] = useState(s.resposta || '');
  const [msg, setMsg] = useState('');
  return (
    <li className="cartao">
      <span><strong>{TIPOS[s.tipo]}</strong> · {s.nome_empresa || 'Equipe'} · {s.email} · {dataHora(s.criado_em)} <Selo tom={SITUACAO[s.status][1]}>{SITUACAO[s.status][0]}</Selo></span>
      <p className="texto-livre">{s.descricao}</p>
      <Seletor rotulo="Situação" opcoes={Object.entries(SITUACAO).map(([valor, [rotulo]]) => ({ valor, rotulo }))} value={status} onChange={(e) => setStatus(e.target.value)} />
      <AreaTexto rotulo="Resposta ao titular" maxLength={2000} value={resposta} onChange={(e) => setResposta(e.target.value)} />
      <Aviso>{msg}</Aviso>
      <Botao variante="contorno" onClick={async () => {
        setMsg('');
        try { await api(`admin/solicitacoes/${s.id}`, { metodo: 'POST', corpo: { status, resposta } }); aoMudar(); } catch (f) { setMsg(f.message); }
      }}>Salvar resposta</Botao>
    </li>
  );
}
