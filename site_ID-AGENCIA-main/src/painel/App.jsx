import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { api, definirConfirmadorMfa, esquecerCsrf, rotaDoPasso } from './api.js';
import ConfirmarMfa from './ConfirmarMfa.jsx';
import Casca from './Casca.jsx';
import { Carregando } from './ui.jsx';
import CadastrarMfa from './telas/CadastrarMfa.jsx';
import Entrar from './telas/Entrar.jsx';
import Inicio from './telas/Inicio.jsx';
import MinhaConta from './telas/MinhaConta.jsx';
import TrocarSenha from './telas/TrocarSenha.jsx';
import VerificarMfa from './telas/VerificarMfa.jsx';
import Clientes from './telas/admin/Clientes.jsx';
import ClienteDetalhe from './telas/admin/ClienteDetalhe.jsx';
import { CronogramasAdmin, EstrategiasAdmin } from './telas/admin/Paginas.jsx';
import { ConteudoCliente, CronogramaCliente, EstrategiasCliente, MetricasCliente, RoteirosCliente } from './telas/cliente/Paginas.jsx';
import { ConteudosAdmin, MetricasAdmin, RoteirosAdmin } from './telas/admin/Paginas.jsx';
import Aprovacoes from './telas/admin/Aprovacoes.jsx';
import Notificacoes from './telas/Notificacoes.jsx';
import { PoliticaPublica, PrivacidadeTitular, SolicitacoesEquipe } from './telas/Privacidade.jsx';

const ContextoSessao = createContext(null);
export const useSessao = () => useContext(ContextoSessao);

export default function App() {
  const [sessao, setSessao] = useState(undefined); // undefined = carregando; null = sem sessão
  const navegar = useNavigate();

  const recarregar = useCallback(async () => {
    try {
      const s = await api('sessao');
      setSessao(s);
      return s;
    } catch {
      setSessao(null);
      return null;
    }
  }, []);

  useEffect(() => {
    recarregar();
  }, [recarregar]);

  // MFA sob demanda: qualquer chamada que receba "mfa_necessario" abre o modal.
  const [pedidoMfa, setPedidoMfa] = useState(null);
  const resolverMfa = useRef(null);
  useEffect(() => {
    definirConfirmadorMfa(
      (fator) =>
        new Promise((resolve) => {
          resolverMfa.current = resolve;
          setPedidoMfa({ fator });
        })
    );
    return () => definirConfirmadorMfa(null);
  }, []);
  const concluirMfa = useCallback((ok, s) => {
    setPedidoMfa(null);
    if (ok && s) setSessao((atual) => ({ ...atual, ...s }));
    resolverMfa.current?.(ok);
    resolverMfa.current = null;
  }, []);
  const confirmarIdentidade = useCallback(
    async () => {
      const fator = await api('mfa/estado').then((r) => r.fator).catch(() => 'verificar');
      return new Promise((resolve) => {
        resolverMfa.current = resolve;
        setPedidoMfa({ fator });
      });
    },
    []
  );

  // Depois de cada etapa (login, MFA, senha), vai para o próximo passo que o servidor indicar.
  const avancar = useCallback(
    (s) => {
      setSessao(s && s.proximo ? s : null);
      navegar(rotaDoPasso(s), { replace: true });
    },
    [navegar]
  );

  const sair = useCallback(
    async (todos = false) => {
      try {
        await api('logout', { metodo: 'POST', corpo: { todos } });
      } catch {
        // mesmo com erro de rede, o painel esquece a sessão local
      }
      esquecerCsrf();
      setSessao(null);
      navegar('/entrar', { replace: true });
    },
    [navegar]
  );

  if (sessao === undefined) return <Carregando texto="Abrindo o painel…" />;

  return (
    <ContextoSessao.Provider value={{ sessao, recarregar, avancar, sair, confirmarIdentidade }}>
      {pedidoMfa && <ConfirmarMfa fator={pedidoMfa.fator} aoConcluir={concluirMfa} />}
      <Routes>
        <Route path="/entrar" element={sessao ? <Navigate to={rotaDoPasso(sessao)} replace /> : <Entrar />} />
        <Route path="/mfa/cadastrar" element={<Etapa passo="cadastrar_mfa"><CadastrarMfa /></Etapa>} />
        <Route path="/mfa/verificar" element={<Etapa passo="verificar_mfa"><VerificarMfa /></Etapa>} />
        <Route path="/senha" element={<Etapa passo="trocar_senha"><TrocarSenha obrigatoria /></Etapa>} />
        <Route path="/admin" element={<Area papel="admin" />}>
          <Route index element={<Inicio />} />
          <Route path="clientes" element={<Clientes />} />
          <Route path="clientes/:id/:aba?" element={<ClienteDetalhe />} />
          <Route path="cronogramas" element={<CronogramasAdmin />} />
          <Route path="estrategias" element={<EstrategiasAdmin />} />
          <Route path="conteudos" element={<ConteudosAdmin />} />
          <Route path="roteiros" element={<RoteirosAdmin />} />
          <Route path="metricas" element={<MetricasAdmin />} />
          <Route path="aprovacoes/videos" element={<Aprovacoes tipo="conteudo" />} />
          <Route path="aprovacoes/roteiros" element={<Aprovacoes tipo="roteiro" />} />
          <Route path="notificacoes" element={<Notificacoes />} />
          <Route path="privacidade" element={<SolicitacoesEquipe />} />
          <Route path="configuracoes" element={<MinhaConta />} />
        </Route>
        <Route path="/cliente" element={<Area papel="cliente" />}>
          <Route index element={<Inicio />} />
          <Route path="cronograma" element={<CronogramaCliente />} />
          <Route path="estrategias" element={<EstrategiasCliente />} />
          <Route path="conteudo" element={<ConteudoCliente />} />
          <Route path="roteiros" element={<RoteirosCliente />} />
          <Route path="metricas" element={<MetricasCliente />} />
          <Route path="notificacoes" element={<Notificacoes />} />
          <Route path="privacidade" element={<PrivacidadeTitular />} />
          <Route path="conta" element={<MinhaConta />} />
        </Route>
        <Route path="/politica-de-privacidade" element={<PoliticaPublica />} />
        <Route path="*" element={<Navigate to={rotaDoPasso(sessao)} replace />} />
      </Routes>
    </ContextoSessao.Provider>
  );
}

// Uma etapa só abre quando é exatamente o próximo passo indicado pelo servidor.
// (A proteção real está na /api e no banco; aqui é só a navegação.)
function Etapa({ passo, children }) {
  const { sessao } = useSessao();
  if (!sessao) return <Navigate to="/entrar" replace />;
  if (sessao.proximo !== passo) return <Navigate to={rotaDoPasso(sessao)} replace />;
  return children;
}

function Area({ papel }) {
  const { sessao } = useSessao();
  const local = useLocation();
  if (!sessao) return <Navigate to="/entrar" replace state={{ de: local.pathname }} />;
  if (sessao.proximo !== 'pronto' || sessao.papel !== papel) return <Navigate to={rotaDoPasso(sessao)} replace />;
  return <Casca papel={papel} />;
}
