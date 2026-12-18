import {
  Bell,
  CalendarDays,
  ChartColumn,
  Clapperboard,
  Compass,
  LayoutDashboard,
  LayoutGrid,
  LogOut,
  Menu,
  ScrollText,
  Settings,
  UserRound,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { Monogram } from '../components/Logo.jsx';
import { useSessao } from './App.jsx';

// Itens ainda não construídos aparecem desativados e com a fase em que chegam:
// nada no menu finge funcionar.
const MENUS = {
  admin: [
    { rotulo: 'Dashboard', icone: LayoutDashboard, para: '/admin', fim: true },
    { rotulo: 'Clientes', icone: Users, para: '/admin/clientes' },
    { rotulo: 'Cronogramas', icone: CalendarDays, para: '/admin/cronogramas' },
    { rotulo: 'Estratégias', icone: Compass, para: '/admin/estrategias' },
    { rotulo: 'Métricas', icone: ChartColumn, fase: 5 },
    { rotulo: 'Aprovação de vídeos', icone: Clapperboard, fase: 4 },
    { rotulo: 'Aprovação de roteiros', icone: ScrollText, fase: 4 },
    { rotulo: 'Notificações', icone: Bell, fase: 5 },
    { rotulo: 'Configurações', icone: Settings, para: '/admin/configuracoes' },
  ],
  cliente: [
    { rotulo: 'Dashboard', icone: LayoutDashboard, para: '/cliente', fim: true },
    { rotulo: 'Cronograma', icone: CalendarDays, para: '/cliente/cronograma' },
    { rotulo: 'Estratégias', icone: Compass, para: '/cliente/estrategias' },
    { rotulo: 'Métricas', icone: ChartColumn, fase: 5 },
    { rotulo: 'Conteúdo mensal', icone: LayoutGrid, fase: 4 },
    { rotulo: 'Aprovação de roteiros', icone: ScrollText, fase: 4 },
    { rotulo: 'Notificações', icone: Bell, fase: 5 },
    { rotulo: 'Minha conta', icone: UserRound, para: '/cliente/conta' },
  ],
};

export default function Casca({ papel }) {
  const { sessao, sair } = useSessao();
  const [aberto, setAberto] = useState(false);
  const local = useLocation();

  useEffect(() => setAberto(false), [local.pathname]);
  useEffect(() => {
    if (!aberto) return;
    const esc = (e) => e.key === 'Escape' && setAberto(false);
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [aberto]);

  return (
    <div className={`casca ${aberto ? 'menu-aberto' : ''}`}>
      <a className="pular" href="#conteudo-painel">Pular para o conteúdo</a>
      <aside className="lateral" aria-label="Menu do painel">
        <div className="lateral-topo">
          <Monogram height={36} />
          <div className="lateral-marca">
            <span>Painel</span>
            <small>{papel === 'admin' ? 'Equipe ID' : 'Área do cliente'}</small>
          </div>
          <button className="lateral-fechar" onClick={() => setAberto(false)} aria-label="Fechar menu">
            <X size={20} />
          </button>
        </div>
        <nav className="lateral-nav">
          {MENUS[papel].map((item) =>
            item.para ? (
              <NavLink key={item.rotulo} to={item.para} end={item.fim} className="lateral-item">
                <item.icone size={18} aria-hidden="true" />
                <span>{item.rotulo}</span>
              </NavLink>
            ) : (
              <span key={item.rotulo} className="lateral-item desativado" aria-disabled="true" title={`Chega na Fase ${item.fase}`}>
                <item.icone size={18} aria-hidden="true" />
                <span>{item.rotulo}</span>
                <small className="fase">Fase {item.fase}</small>
              </span>
            )
          )}
        </nav>
        <div className="lateral-rodape">
          <div className="usuario">
            <span className="usuario-inicial" aria-hidden="true">{(sessao?.nome || '·').slice(0, 1)}</span>
            <span className="usuario-nome">{sessao?.nome || (papel === 'admin' ? 'Equipe ID' : 'Cliente')}</span>
          </div>
          <button className="lateral-item sair" onClick={() => sair(false)}>
            <LogOut size={18} aria-hidden="true" />
            <span>Sair</span>
          </button>
        </div>
      </aside>
      <div className="lateral-fundo" onClick={() => setAberto(false)} aria-hidden="true" />

      <div className="principal">
        <header className="barra">
          <button className="barra-menu" onClick={() => setAberto(true)} aria-label="Abrir menu" aria-expanded={aberto}>
            <Menu size={22} />
          </button>
          <Monogram height={28} />
        </header>
        <main id="conteudo-painel" className="conteudo" tabIndex={-1}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
