import { Check, Plus, Search, UserPlus, Users, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, qs } from '../../api.js';
import { LogoCliente } from '../../componentes.jsx';
import { Aviso, Botao, Campo, CampoCor, Carregando, Confirmar, ErroCarga, Modal, Rotulo, Seletor, Selo, Titulo, Vazio, dataHora, useApi } from '../../ui.jsx';

const FILTROS = [
  { id: '', rotulo: 'Ativos e suspensos' },
  { id: 'ativo', rotulo: 'Ativos' },
  { id: 'suspenso', rotulo: 'Suspensos' },
  { id: 'arquivado', rotulo: 'Arquivados' },
];
const ACESSO = {
  ativo: { tom: 'ok', rotulo: 'Acesso ativo' },
  pendente: { tom: 'pendente', rotulo: 'Aguardando 1º acesso' },
  sem_acesso: { tom: 'aviso', rotulo: 'Sem acesso' },
};

export default function Clientes() {
  const [busca, setBusca] = useState('');
  const [buscaAtiva, setBuscaAtiva] = useState('');
  const [status, setStatus] = useState('');
  const [criando, setCriando] = useState(false);
  const { dados, erro, carregando, recarregar } = useApi(`clientes${qs({ busca: buscaAtiva, status })}`);

  useEffect(() => {
    const t = setTimeout(() => setBuscaAtiva(busca.trim()), 300);
    return () => clearTimeout(t);
  }, [busca]);

  const clientes = dados?.clientes || [];
  return (
    <div className="pagina">
      <header className="pagina-topo com-acoes">
        <Rotulo>Equipe ID</Rotulo>
        <Titulo texto="*Clientes*." />
        <p className="pagina-texto">Cadastro, identidade visual e acesso de cada cliente.</p>
        <div className="pagina-acoes">
          <Botao icone={Plus} onClick={() => setCriando(true)}>Novo cliente</Botao>
        </div>
      </header>

      <PedidosAcesso aoMudar={recarregar} />

      <div className="barra-filtros">
        <label className="busca">
          <Search size={18} aria-hidden="true" />
          <input type="search" placeholder="Buscar pelo nome da empresa" aria-label="Buscar cliente" value={busca} onChange={(e) => setBusca(e.target.value)} maxLength={80} />
        </label>
        <div className="pilulas" role="group" aria-label="Filtrar por status">
          {FILTROS.map((f) => (
            <button key={f.id} type="button" className="pilula" aria-pressed={status === f.id} onClick={() => setStatus(f.id)}>
              {f.rotulo}
            </button>
          ))}
        </div>
      </div>

      {erro && <ErroCarga erro={erro} aoTentar={recarregar} />}
      {carregando && !dados && <Carregando texto="Carregando clientes…" />}
      {dados && !clientes.length && (
        <Vazio icone={Users} titulo={buscaAtiva || status ? 'Nada encontrado.' : 'Nenhum cliente ainda.'} texto={buscaAtiva || status ? 'Ajuste a busca ou o filtro.' : 'Cadastre o primeiro cliente para começar.'}>
          {!buscaAtiva && !status && <Botao icone={Plus} onClick={() => setCriando(true)}>Novo cliente</Botao>}
        </Vazio>
      )}
      <div className="lista-clientes">
        {clientes.map((c) => (
          <Link key={c.id} to={`/admin/clientes/${c.id}`} className="item-cliente">
            <LogoCliente cliente={c} />
            <div>
              <div className="item-cliente-nome">{c.nome_empresa}</div>
              <div className="item-cliente-sub">{[c.contato_nome, c.contato_email, c.instagram && `@${c.instagram}`].filter(Boolean).join(' · ') || 'Sem contato cadastrado'}</div>
            </div>
            <div className="item-cliente-selos">
              {(c.cor_primaria || c.cor_secundaria) && (
                <span className="cores" aria-label="Cores da marca">
                  {[c.cor_primaria, c.cor_secundaria].filter(Boolean).map((cor) => <i key={cor} style={{ '--c': cor }} />)}
                </span>
              )}
              {c.status !== 'ativo' && <Selo tom={c.status === 'suspenso' ? 'alerta' : 'neutro'}>{c.status === 'suspenso' ? 'Suspenso' : 'Arquivado'}</Selo>}
              <Selo tom={ACESSO[c.acesso].tom}>{ACESSO[c.acesso].rotulo}</Selo>
            </div>
          </Link>
        ))}
      </div>

      {criando && <NovoCliente aoFechar={() => setCriando(false)} />}
    </div>
  );
}

function NovoCliente({ aoFechar }) {
  const navegar = useNavigate();
  const [f, setF] = useState({ nome_empresa: '', contato_nome: '', contato_email: '', contato_telefone: '', instagram: '', cor_primaria: '', cor_secundaria: '' });
  const [erro, setErro] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const campo = (k) => ({ value: f[k], onChange: (e) => setF({ ...f, [k]: e.target.value }) });

  async function salvar(e) {
    e.preventDefault();
    setErro(null);
    setEnviando(true);
    try {
      const r = await api('clientes', { metodo: 'POST', corpo: f });
      navegar(`/admin/clientes/${r.cliente.id}`);
    } catch (falha) {
      setErro(falha);
    } finally {
      setEnviando(false);
    }
  }
  const erroDe = (k) => (erro?.dados?.campo === k ? erro.message : undefined);

  return (
    <Modal titulo="Novo *cliente*." aoFechar={aoFechar} largo>
      <form className="form" onSubmit={salvar} noValidate>
        <div className="form-grade">
          <div className="inteiro">
            <Campo rotulo="Nome da empresa *" autoFocus maxLength={160} erro={erroDe('nome_empresa')} {...campo('nome_empresa')} />
          </div>
          <Campo rotulo="Contato" maxLength={160} erro={erroDe('contato_nome')} {...campo('contato_nome')} />
          <Campo rotulo="E-mail do contato" tipo="email" maxLength={254} erro={erroDe('contato_email')} {...campo('contato_email')} />
          <Campo rotulo="Telefone" tipo="tel" maxLength={40} erro={erroDe('contato_telefone')} {...campo('contato_telefone')} />
          <Campo rotulo="Instagram" placeholder="@perfil" maxLength={60} erro={erroDe('instagram')} {...campo('instagram')} />
          <CampoCor rotulo="Cor principal" value={f.cor_primaria} onChange={(v) => setF({ ...f, cor_primaria: v })} />
          <CampoCor rotulo="Cor secundária" value={f.cor_secundaria} onChange={(v) => setF({ ...f, cor_secundaria: v })} />
        </div>
        {erro && !erro.dados?.campo && <Aviso>{erro.message}</Aviso>}
        {erro?.dados?.campo?.startsWith('cor') && <Aviso>{erro.message}</Aviso>}
        <div className="modal-acoes">
          <Botao variante="contorno" type="button" onClick={aoFechar}>Cancelar</Botao>
          <Botao type="submit" carregando={enviando}>Cadastrar</Botao>
        </div>
      </form>
    </Modal>
  );
}

// Contas criadas pelos próprios clientes, aguardando aprovação.
function PedidosAcesso({ aoMudar }) {
  const { dados, recarregar } = useApi('admin/pedidos');
  const clientes = useApi('clientes?status=ativo');
  const [aprovando, setAprovando] = useState(null);
  const [recusando, setRecusando] = useState(null);
  const pedidos = dados?.pedidos || [];
  if (!pedidos.length) return null;
  const semAcesso = (clientes.dados?.clientes || []).filter((c) => c.acesso === 'sem_acesso');
  const atualizar = () => {
    recarregar();
    clientes.recarregar();
    aoMudar();
  };
  return (
    <section className="pedidos" aria-label="Pedidos de acesso">
      <h2 className="secao-titulo"><UserPlus size={20} aria-hidden="true" /> Pedidos de acesso <span className="aba-contagem">{pedidos.length}</span></h2>
      <ul className="lista-pedidos">
        {pedidos.map((p) => (
          <li key={p.id}>
            <div>
              <strong>{p.empresa}</strong>
              <span className="mudo">{p.nome} · {p.email}{p.telefone ? ` · ${p.telefone}` : ''} · pediu em {dataHora(p.criado_em)}</span>
            </div>
            <div className="linha-botoes">
              <Botao variante="contorno" icone={X} onClick={() => setRecusando(p)}>Recusar</Botao>
              <Botao icone={Check} onClick={() => setAprovando(p)}>Aprovar</Botao>
            </div>
          </li>
        ))}
      </ul>
      {aprovando && <AprovarPedido pedido={aprovando} clientes={semAcesso} aoFechar={() => setAprovando(null)} aoConcluir={() => { setAprovando(null); atualizar(); }} />}
      {recusando && (
        <Confirmar
          titulo="Recusar pedido?"
          texto={`A conta de ${recusando.email} será excluída. A pessoa pode se cadastrar de novo depois.`}
          rotuloConfirmar="Recusar e excluir"
          perigo
          aoConfirmar={async () => {
            await api(`admin/pedidos/${recusando.id}/recusar`, { metodo: 'POST' });
            atualizar();
          }}
          aoFechar={() => setRecusando(null)}
        />
      )}
    </section>
  );
}

function AprovarPedido({ pedido, clientes, aoFechar, aoConcluir }) {
  const navegar = useNavigate();
  const [destino, setDestino] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  async function aprovar() {
    setErro('');
    setEnviando(true);
    try {
      const r = await api(`admin/pedidos/${pedido.id}/aprovar`, { metodo: 'POST', corpo: destino ? { cliente_id: destino } : {} });
      aoConcluir();
      navegar(`/admin/clientes/${r.cliente_id}`);
    } catch (f) {
      setErro(f.message);
    } finally {
      setEnviando(false);
    }
  }
  return (
    <Modal titulo={`Aprovar ${pedido.empresa}?`} texto={`${pedido.nome} (${pedido.email}) passa a ver o painel da empresa.`} aoFechar={aoFechar}>
      <div className="form">
        <Seletor
          rotulo="Empresa no painel"
          value={destino}
          onChange={(e) => setDestino(e.target.value)}
          opcoes={[{ valor: '', rotulo: `Criar novo cliente: ${pedido.empresa}` }, ...clientes.map((c) => ({ valor: c.id, rotulo: `Usar cliente já cadastrado: ${c.nome_empresa}` }))]}
        />
        <Aviso>{erro}</Aviso>
        <div className="modal-acoes">
          <Botao variante="contorno" onClick={aoFechar}>Cancelar</Botao>
          <Botao icone={Check} carregando={enviando} onClick={aprovar}>Aprovar acesso</Botao>
        </div>
      </div>
    </Modal>
  );
}
