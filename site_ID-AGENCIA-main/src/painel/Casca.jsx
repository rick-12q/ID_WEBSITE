import {
  Bell,
  CalendarDays,
  ChartColumn,
  Clapperboard,
  Compass,
  Handshake,
  LayoutDashboard,
  LayoutGrid,
  LogOut,
  Menu,
  ArrowUpLeft,
  ScrollText,
  Settings,
  ShieldCheck,
  UserRound,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { Monogram } from '../components/Logo.jsx';
import { useSessao } from './App.jsx';
import { Sino } from './telas/Notificacoes.jsx';
import { URL_SITE } from './ui.jsx';

// Itens ainda não construídos aparecem desativados e com a fase em que chegam:
// nada no menu finge funcionar.
const MENUS = {
  admin: [
    { rotulo: 'Dashboard', icone: LayoutDashboard, para: '/admin', fim: true },
    { rotulo: 'CRM ID', icone: Handshake, para: '/admin/crm' },
    { rotulo: 'Clientes', icone: Users, para: '/admin/clientes' },
    { rotulo: 'Cronogramas', icone: CalendarDays, para: '/admin/cronogramas' },
    { rotulo: 'Estratégias', icone: Compass, para: '/admin/estrategias' },
    { rotulo: 'Conteúdo mensal', icone: LayoutGrid, para: '/admin/conteudos' },
    { rotulo: 'Roteiros', icone: ScrollText, para: '/admin/roteiros' },
    { rotulo: 'Métricas', icone: ChartColumn, para: '/admin/metricas' },
    { rotulo: 'Aprovação de vídeos', icone: Clapperboard, para: '/admin/aprovacoes/videos' },
    { rotulo: 'Aprovação de roteiros', icone: ScrollText, para: '/admin/aprovacoes/roteiros' },
    { rotulo: 'Notificações', icone: Bell, para: '/admin/notificacoes' },
    { rotulo: 'Privacidade (LGPD)', icone: ShieldCheck, para: '/admin/privacidade' },
    { rotulo: 'Configurações', icone: Settings, para: '/admin/configuracoes' },
  ],
  cliente: [
    { rotulo: 'Dashboard', icone: LayoutDashboard, para: '/cliente', fim: true },
    { rotulo: 'Cronograma', icone: CalendarDays, para: '/cliente/cronograma' },
    { rotulo: 'Estratégias', icone: Compass, para: '/cliente/estrategias' },
    { rotulo: 'Métricas', icone: ChartColumn, para: '/cliente/metricas' },
    { rotulo: 'Conteúdo mensal', icone: LayoutGrid, para: '/cliente/conteudo' },
    { rotulo: 'Aprovação de roteiros', icone: ScrollText, para: '/cliente/roteiros' },
    { rotulo: 'Notificações', icone: Bell, para: '/cliente/notificacoes' },
    { rotulo: 'Privacidade', icone: ShieldCheck, para: '/cliente/privacidade' },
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
          {MENUS[papel].map((item, n) =>
            item.para ? (
              <NavLink key={item.rotulo} to={item.para} end={item.fim} className="lateral-item" style={{ '--i': n }}>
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
          <a className="lateral-item voltar-site" href={URL_SITE}>
            <ArrowUpLeft size={18} aria-hidden="true" />
            <span>Voltar para o site</span>
          </a>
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
          <Sino papel={papel} />
        </header>
        <div className="sino-desktop"><Sino papel={papel} /></div>
        <main id="conteudo-painel" className="conteudo" tabIndex={-1}>
          <div key={local.pathname} className="transicao">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
