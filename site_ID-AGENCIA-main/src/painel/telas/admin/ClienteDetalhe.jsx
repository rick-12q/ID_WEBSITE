import { Archive, ArrowLeft, CalendarDays, ChartColumn, Check, Clapperboard, Compass, Copy, ImageUp, KeyRound, PauseCircle, PlayCircle, ScrollText, Trash2, UserPlus } from 'lucide-react';
import { useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../../api.js';
import { LogoCliente } from '../../componentes.jsx';
import { Abas, Aviso, Botao, Campo, CampoCor, Carregando, Confirmar, ErroCarga, Modal, Rotulo, Selo, Titulo, Vazio, dataHora, useApi } from '../../ui.jsx';

const NOMES_TABELA = { clientes: 'Cadastro', atividades: 'Cronograma', estrategias: 'Estratégia', conteudos: 'Conteúdo', roteiros: 'Roteiro', metricas: 'Métricas' };
const NOMES_STATUS = {
  ativo: 'ativo', suspenso: 'suspenso', arquivado: 'arquivado', a_fazer: 'a fazer', em_andamento: 'em andamento', concluida: 'concluída',
  cancelada: 'cancelada', pendente: 'pendente', ajustes: 'ajustes solicitados', aprovado: 'aprovado',
};

export default function ClienteDetalhe() {
  const { id } = useParams();
  const [aba, setAba] = useState('dados');
  const { dados, erro, carregando, recarregar, setDados } = useApi(`clientes/${id}`);

  if (erro && !dados) return <div className="pagina"><VoltarClientes /><ErroCarga erro={erro} aoTentar={recarregar} /></div>;
  if (carregando && !dados) return <Carregando texto="Carregando cliente…" />;
  const { cliente, acesso } = dados;

  return (
    <div className="pagina">
      <VoltarClientes />
      <header className="pagina-topo">
        <div className="cabeca-cliente">
          <LogoCliente cliente={cliente} tamanho={64} />
          <div>
            <Rotulo>Cliente</Rotulo>
            <Titulo texto={cliente.nome_empresa} />
          </div>
          {cliente.status !== 'ativo' && <Selo tom={cliente.status === 'suspenso' ? 'alerta' : 'neutro'}>{cliente.status === 'suspenso' ? 'Suspenso' : 'Arquivado'}</Selo>}
        </div>
      </header>

      <nav className="atalhos" aria-label="Áreas deste cliente">
        {[
          { para: 'cronogramas', icone: CalendarDays, rotulo: 'Cronograma' },
          { para: 'estrategias', icone: Compass, rotulo: 'Estratégias' },
          { para: 'conteudos', icone: Clapperboard, rotulo: 'Conteúdo mensal' },
          { para: 'roteiros', icone: ScrollText, rotulo: 'Roteiros' },
          { para: 'metricas', icone: ChartColumn, rotulo: 'Métricas' },
        ].map((a) => (
          <Link key={a.para} to={`/admin/${a.para}?cliente=${cliente.id}`} className="atalho">
            <a.icone size={18} aria-hidden="true" />
            <span>{a.rotulo}</span>
          </Link>
        ))}
      </nav>

      <Abas
        rotulo="Seções do cliente"
        ativa={aba}
        aoTrocar={setAba}
        abas={[
          { id: 'dados', rotulo: 'Dados e marca' },
          { id: 'acesso', rotulo: 'Acesso' },
          { id: 'historico', rotulo: 'Histórico' },
        ]}
      />
      {aba === 'dados' && <AbaDados cliente={cliente} aoSalvar={(c) => setDados((d) => ({ ...d, cliente: { ...d.cliente, ...c } }))} recarregar={recarregar} />}
      {aba === 'acesso' && <AbaAcesso cliente={cliente} acesso={acesso} recarregar={recarregar} />}
      {aba === 'historico' && <AbaHistorico id={cliente.id} />}
    </div>
  );
}

function VoltarClientes() {
  return (
    <Link to="/admin/clientes" className="voltar">
      <ArrowLeft size={16} aria-hidden="true" /> Clientes
    </Link>
  );
}

// ------------------------------------------------------------------ dados e marca
function AbaDados({ cliente, aoSalvar, recarregar }) {
  const navegar = useNavigate();
  const [f, setF] = useState({
    nome_empresa: cliente.nome_empresa || '',
    contato_nome: cliente.contato_nome || '',
    contato_email: cliente.contato_email || '',
    contato_telefone: cliente.contato_telefone || '',
    instagram: cliente.instagram || '',
    cor_primaria: cliente.cor_primaria || '',
    cor_secundaria: cliente.cor_secundaria || '',
  });
  const [erro, setErro] = useState(null);
  const [ok, setOk] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [confirmar, setConfirmar] = useState(null);
  const campo = (k) => ({ value: f[k], onChange: (e) => setF({ ...f, [k]: e.target.value }) });
  const erroDe = (k) => (erro?.dados?.campo === k ? erro.message : undefined);

  async function salvar(e) {
    e.preventDefault();
    setErro(null);
    setOk(false);
    setEnviando(true);
    try {
      const r = await api(`clientes/${cliente.id}`, { metodo: 'POST', corpo: f });
      aoSalvar(r.cliente);
      setOk(true);
    } catch (falha) {
      setErro(falha);
    } finally {
      setEnviando(false);
    }
  }

  async function mudarStatus(status) {
    const r = await api(`clientes/${cliente.id}/status`, { metodo: 'POST', corpo: { status } });
    recarregar();
    return r;
  }

  const acoesStatus = {
    suspender: { titulo: 'Suspender *acesso*?', texto: 'O cliente perde o acesso ao painel na hora (inclusive sessões abertas). Nada é apagado.', rotulo: 'Suspender', status: 'suspenso' },
    reativar: { titulo: 'Reativar *cliente*?', texto: 'O acesso volta a funcionar com a mesma senha.', rotulo: 'Reativar', status: 'ativo' },
    arquivar: { titulo: 'Arquivar *cliente*?', texto: 'Some das listas e perde o acesso. Os dados ficam guardados e dá para reativar.', rotulo: 'Arquivar', status: 'arquivado' },
  };

  return (
    <section className="cartoes dois">
      <article className="cartao">
        <h2 className="cartao-titulo">Cadastro</h2>
        <form className="form" onSubmit={salvar} noValidate>
          <Campo rotulo="Nome da empresa *" maxLength={160} erro={erroDe('nome_empresa')} {...campo('nome_empresa')} />
          <Campo rotulo="Contato" maxLength={160} erro={erroDe('contato_nome')} {...campo('contato_nome')} />
          <Campo rotulo="E-mail do contato" tipo="email" maxLength={254} erro={erroDe('contato_email')} {...campo('contato_email')} />
          <Campo rotulo="Telefone" tipo="tel" maxLength={40} erro={erroDe('contato_telefone')} {...campo('contato_telefone')} />
          <Campo rotulo="Instagram" placeholder="@perfil" maxLength={60} erro={erroDe('instagram')} {...campo('instagram')} />
          <div className="form-grade">
            <CampoCor rotulo="Cor principal" value={f.cor_primaria} onChange={(v) => setF({ ...f, cor_primaria: v })} />
            <CampoCor rotulo="Cor secundária" value={f.cor_secundaria} onChange={(v) => setF({ ...f, cor_secundaria: v })} />
          </div>
          {erro && (!erro.dados?.campo || erro.dados.campo.startsWith('cor')) && <Aviso>{erro.message}</Aviso>}
          {ok && <Aviso tipo="ok">Alterações salvas.</Aviso>}
          <Botao type="submit" carregando={enviando}>Salvar alterações</Botao>
        </form>
      </article>

      <div className="cartoes">
        <EnvioLogo cliente={cliente} aoMudar={recarregar} />
        <article className="cartao zona-perigo">
          <h2 className="cartao-titulo">Status</h2>
          <p>Hoje: <strong>{cliente.status === 'ativo' ? 'ativo' : cliente.status === 'suspenso' ? 'suspenso' : 'arquivado'}</strong>.</p>
          <div className="linha-botoes">
            {cliente.status === 'ativo' && <Botao variante="contorno" icone={PauseCircle} onClick={() => setConfirmar('suspender')}>Suspender</Botao>}
            {cliente.status !== 'ativo' && <Botao variante="contorno" icone={PlayCircle} onClick={() => setConfirmar('reativar')}>Reativar</Botao>}
            {cliente.status !== 'arquivado' && <Botao variante="contorno" icone={Archive} onClick={() => setConfirmar('arquivar')}>Arquivar</Botao>}
            <Botao variante="contorno" icone={Trash2} onClick={() => setConfirmar('excluir')}>Excluir</Botao>
          </div>
        </article>
      </div>

      {confirmar && confirmar !== 'excluir' && (
        <Confirmar
          titulo={acoesStatus[confirmar].titulo}
          texto={acoesStatus[confirmar].texto}
          rotuloConfirmar={acoesStatus[confirmar].rotulo}
          perigo={confirmar !== 'reativar'}
          aoConfirmar={() => mudarStatus(acoesStatus[confirmar].status)}
          aoFechar={() => setConfirmar(null)}
        />
      )}
      {confirmar === 'excluir' && (
        <Confirmar
          titulo="Excluir *cliente*?"
          texto="Só é possível excluir um cliente sem acesso e sem nenhum dado. Se ele já tiver dados, arquive."
          rotuloConfirmar="Excluir definitivamente"
          perigo
          aoConfirmar={async () => {
            await api(`clientes/${cliente.id}/excluir`, { metodo: 'POST' });
            navegar('/admin/clientes', { replace: true });
          }}
          aoFechar={() => setConfirmar(null)}
        />
      )}
    </section>
  );
}

function EnvioLogo({ cliente, aoMudar }) {
  const entrada = useRef(null);
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [versao, setVersao] = useState(0);

  async function enviar(arquivo) {
    setErro('');
    if (!arquivo) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(arquivo.type)) return setErro('Use PNG, JPG ou WebP.');
    if (arquivo.size > 2 * 1024 * 1024) return setErro('A logo pode ter no máximo 2 MB.');
    setEnviando(true);
    try {
      await api(`clientes/${cliente.id}/logo`, { metodo: 'POST', arquivo });
      setVersao(Date.now());
      aoMudar();
    } catch (f) {
      setErro(f.message);
    } finally {
      setEnviando(false);
      if (entrada.current) entrada.current.value = '';
    }
  }
  async function remover() {
    setErro('');
    try {
      await api(`clientes/${cliente.id}/logo/remover`, { metodo: 'POST' });
      aoMudar();
    } catch (f) {
      setErro(f.message);
    }
  }

  return (
    <article className="cartao">
      <h2 className="cartao-titulo">Logo</h2>
      <div className="logo-envio">
        <LogoCliente cliente={{ ...cliente, versao_logo: versao || undefined }} tamanho={72} />
        <div className="linha-botoes">
          <input ref={entrada} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => enviar(e.target.files?.[0])} />
          <Botao variante="contorno" icone={ImageUp} carregando={enviando} onClick={() => entrada.current?.click()}>
            {cliente.tem_logo ? 'Trocar logo' : 'Enviar logo'}
          </Botao>
          {cliente.tem_logo && <Botao variante="contorno" onClick={remover}>Remover</Botao>}
        </div>
      </div>
      <p>PNG, JPG ou WebP, até 2 MB. Fica num armazenamento privado: só a equipe e o próprio cliente veem.</p>
      <Aviso>{erro}</Aviso>
    </article>
  );
}

// ------------------------------------------------------------------ acesso
function AbaAcesso({ cliente, acesso, recarregar }) {
  const [criando, setCriando] = useState(false);
  const [senha, setSenha] = useState(null);
  const [confirmarSenha, setConfirmarSenha] = useState(false);

  if (!acesso) {
    return (
      <>
        <Vazio icone={UserPlus} titulo="Sem acesso ainda." texto="Cada cliente tem um único acesso. Crie o login e envie a senha temporária por um canal seguro.">
          <Botao icone={UserPlus} disabled={cliente.status !== 'ativo'} onClick={() => setCriando(true)}>Criar acesso</Botao>
          {cliente.status !== 'ativo' && <p>Reative o cliente para criar o acesso.</p>}
        </Vazio>
        {criando && (
          <CriarAcesso
            cliente={cliente}
            aoFechar={() => setCriando(false)}
            aoCriar={(r) => {
              setCriando(false);
              setSenha(r);
              recarregar();
            }}
          />
        )}
        {senha && <SenhaRevelada {...senha} aoFechar={() => setSenha(null)} />}
      </>
    );
  }

  return (
    <section className="cartoes dois">
      <article className="cartao">
        <h2 className="cartao-titulo">Login do cliente</h2>
        <dl className="linha-info">
          <dt>E-mail</dt>
          <dd>{acesso.email}</dd>
          <dt>Nome</dt>
          <dd>{acesso.nome || '—'}</dd>
          <dt>Situação</dt>
          <dd>
            {acesso.bloqueado ? <Selo tom="alerta">Bloqueado</Selo> : acesso.precisa_trocar_senha ? <Selo tom="pendente">Aguardando troca da senha temporária</Selo> : <Selo tom="ok">Ativo</Selo>}
          </dd>
          <dt>Último acesso</dt>
          <dd>{acesso.ultimo_acesso ? dataHora(acesso.ultimo_acesso) : 'Ainda não entrou'}</dd>
          <dt>Criado em</dt>
          <dd>{dataHora(acesso.criado_em)}</dd>
        </dl>
      </article>
      <article className="cartao">
        <KeyRound size={22} aria-hidden="true" />
        <h2 className="cartao-titulo">Nova senha temporária</h2>
        <p>Gera uma senha nova, invalida a atual e obriga o cliente a criar a própria senha no próximo acesso.</p>
        <Botao variante="contorno" onClick={() => setConfirmarSenha(true)}>Gerar nova senha</Botao>
      </article>
      {confirmarSenha && (
        <Confirmar
          titulo="Gerar nova *senha*?"
          texto="A senha atual do cliente deixa de funcionar."
          rotuloConfirmar="Gerar"
          aoConfirmar={async () => {
            const r = await api(`clientes/${cliente.id}/acesso/nova-senha`, { metodo: 'POST' });
            setSenha(r);
            recarregar();
          }}
          aoFechar={() => setConfirmarSenha(false)}
        />
      )}
      {senha && <SenhaRevelada {...senha} aoFechar={() => setSenha(null)} />}
    </section>
  );
}

function CriarAcesso({ cliente, aoFechar, aoCriar }) {
  const [email, setEmail] = useState(cliente.contato_email || '');
  const [nome, setNome] = useState(cliente.contato_nome || '');
  const [erro, setErro] = useState(null);
  const [enviando, setEnviando] = useState(false);
  async function criar(e) {
    e.preventDefault();
    setErro(null);
    setEnviando(true);
    try {
      aoCriar(await api(`clientes/${cliente.id}/acesso`, { metodo: 'POST', corpo: { email, nome } }));
    } catch (f) {
      setErro(f);
    } finally {
      setEnviando(false);
    }
  }
  return (
    <Modal titulo="Criar *acesso*." texto="O cliente entra com este e-mail e uma senha temporária, que ele troca no primeiro acesso." aoFechar={aoFechar}>
      <form className="form" onSubmit={criar} noValidate>
        <Campo rotulo="E-mail de login *" tipo="email" autoFocus maxLength={254} value={email} onChange={(e) => setEmail(e.target.value)} erro={erro?.dados?.campo === 'email' ? erro.message : undefined} />
        <Campo rotulo="Nome de quem vai usar" maxLength={120} value={nome} onChange={(e) => setNome(e.target.value)} />
        {erro && erro.dados?.campo !== 'email' && <Aviso>{erro.message}</Aviso>}
        <div className="modal-acoes">
          <Botao variante="contorno" type="button" onClick={aoFechar}>Cancelar</Botao>
          <Botao type="submit" carregando={enviando}>Criar acesso</Botao>
        </div>
      </form>
    </Modal>
  );
}

// A senha temporária aparece uma única vez e não fica guardada em lugar nenhum do painel.
function SenhaRevelada({ email, senha_temporaria, aoFechar }) {
  const [copiado, setCopiado] = useState(false);
  async function copiar() {
    try {
      await navigator.clipboard.writeText(`Login: ${email}\nSenha temporária: ${senha_temporaria}`);
      setCopiado(true);
    } catch {
      setCopiado(false);
    }
  }
  return (
    <Modal titulo="Senha *temporária*." texto="Copie agora: ela não será mostrada de novo. Envie por um canal privado (não poste em grupos)." aoFechar={aoFechar}>
      <div className="senha-revelada">
        <p>Login: {email}</p>
        <code>{senha_temporaria}</code>
        <Botao variante="claro" icone={copiado ? Check : Copy} onClick={copiar}>{copiado ? 'Copiado' : 'Copiar login e senha'}</Botao>
      </div>
      <div className="modal-acoes">
        <Botao onClick={aoFechar}>Pronto</Botao>
      </div>
    </Modal>
  );
}

// ------------------------------------------------------------------ histórico
function AbaHistorico({ id }) {
  const { dados, erro, carregando, recarregar } = useApi(`clientes/${id}/historico?limite=100`);
  if (erro) return <ErroCarga erro={erro} aoTentar={recarregar} />;
  if (carregando && !dados) return <Carregando />;
  const itens = dados.historico;
  if (!itens.length) return <Vazio titulo="Sem histórico." texto="As ações neste cliente aparecem aqui." />;
  return (
    <ol className="linha-tempo">
      {itens.map((h) => (
        <li key={h.id}>
          <strong>
            {NOMES_TABELA[h.tabela] || h.tabela} {h.acao === 'criado' ? 'criado' : h.acao === 'excluido' ? 'excluído' : 'alterado'}
            {h.status_anterior && h.status_atual && h.status_anterior !== h.status_atual
              ? ` · ${NOMES_STATUS[h.status_anterior] || h.status_anterior} → ${NOMES_STATUS[h.status_atual] || h.status_atual}`
              : ''}
          </strong>
          <span>
            {dataHora(h.criado_em)} · {h.autor || 'Sistema'}
          </span>
        </li>
      ))}
    </ol>
  );
}
