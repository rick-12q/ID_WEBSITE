// Sino (contagem) e página de notificações internas. Sem e-mail: tudo dentro do painel.
import { Bell, CheckCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { Botao, Carregando, ErroCarga, Rotulo, Titulo, Vazio, dataHora, useApi } from '../ui.jsx';

// Consulta a cada 60 s só com a aba visível (economia do plano gratuito).
export function Sino({ papel }) {
  const [n, setN] = useState(0);
  const local = useLocation();
  useEffect(() => {
    let ativo = true;
    let t;
    const buscar = () => {
      if (document.visibilityState !== 'visible') return;
      api('notificacoes/contagem', { semRepetir: true })
        .then((r) => ativo && setN(r.nao_lidas))
        .catch(() => {});
    };
    buscar();
    t = setInterval(buscar, 60000);
    document.addEventListener('visibilitychange', buscar);
    return () => {
      ativo = false;
      clearInterval(t);
      document.removeEventListener('visibilitychange', buscar);
    };
  }, [local.pathname]);
  return (
    <Link to={`/${papel}/notificacoes`} className="sino" aria-label={n ? `Notificações: ${n} não lida(s)` : 'Notificações'}>
      <Bell size={20} aria-hidden="true" />
      {n > 0 && <span className="sino-contagem">{n > 99 ? '99+' : n}</span>}
    </Link>
  );
}

export default function Notificacoes() {
  const { dados, erro, carregando, recarregar } = useApi('notificacoes');
  const navegar = useNavigate();
  const lista = dados?.notificacoes || [];
  async function abrir(n) {
    if (!n.lida_em) await api('notificacoes/lidas', { metodo: 'POST', corpo: { ids: [n.id] } }).catch(() => {});
    if (n.link) navegar(n.link.replace(/^\/painel/, ''));
    else recarregar();
  }
  return (
    <div className="pagina">
      <header className="pagina-topo com-acoes">
        <Rotulo>Avisos</Rotulo>
        <Titulo texto="*Notificações*." />
        <p className="pagina-texto">Aprovações, comentários, novos conteúdos e lembretes.</p>
        <div className="pagina-acoes">
          {dados?.nao_lidas > 0 && (
            <Botao variante="contorno" icone={CheckCheck} onClick={async () => { await api('notificacoes/lidas', { metodo: 'POST', corpo: {} }); recarregar(); }}>
              Marcar todas como lidas
            </Botao>
          )}
        </div>
      </header>
      {erro && <ErroCarga erro={erro} aoTentar={recarregar} />}
      {carregando && !dados && <Carregando />}
      {dados && !lista.length && <Vazio icone={Bell} titulo="Tudo em dia." texto="Nenhuma notificação por enquanto." />}
      <ul className="lista-notificacoes">
        {lista.map((n) => (
          <li key={n.id}>
            <button type="button" className={`notificacao ${n.lida_em ? '' : 'nao-lida'}`} onClick={() => abrir(n)}>
              <span className="notificacao-titulo">{n.titulo}</span>
              <span className="mudo">{dataHora(n.criado_em)}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
