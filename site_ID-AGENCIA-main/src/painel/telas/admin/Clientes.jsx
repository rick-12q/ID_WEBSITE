import { Plus, Search, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, qs } from '../../api.js';
import { LogoCliente } from '../../componentes.jsx';
import { Aviso, Botao, Campo, CampoCor, Carregando, ErroCarga, Modal, Rotulo, Selo, Titulo, Vazio, useApi } from '../../ui.jsx';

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
