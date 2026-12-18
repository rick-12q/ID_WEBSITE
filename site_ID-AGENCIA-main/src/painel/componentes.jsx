// Componentes do painel ligados a dados (logo do cliente, seletor de cliente).
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Seletor, useApi } from './ui.jsx';

// Logo servida pela /api (bucket privado). Sem logo: inicial com a cor do cliente.
export function LogoCliente({ cliente, tamanho = 44 }) {
  const [falhou, setFalhou] = useState(false);
  useEffect(() => setFalhou(false), [cliente?.id, cliente?.versao_logo]);
  const inicial = (cliente?.nome_empresa || '?').trim().slice(0, 1).toUpperCase();
  const estilo = { '--tam': `${tamanho}px`, '--cor-cliente': cliente?.cor_primaria || 'var(--azul)' };
  if (cliente?.tem_logo && !falhou) {
    return (
      <span className="logo-cliente" style={estilo}>
        <img src={`/api/clientes/${cliente.id}/logo${cliente.versao_logo ? `?v=${cliente.versao_logo}` : ''}`} alt={`Logo de ${cliente.nome_empresa}`} onError={() => setFalhou(true)} />
      </span>
    );
  }
  return (
    <span className="logo-cliente sem-logo" style={estilo} aria-hidden="true">
      {inicial}
    </span>
  );
}

// Seletor de cliente para as páginas da equipe (cronogramas, estratégias, métricas…).
// O cliente escolhido fica na URL (?cliente=), então dá para compartilhar o link e voltar.
export function useClienteEscolhido() {
  const [params, setParams] = useSearchParams();
  const lista = useApi('clientes?status=ativo');
  const clientes = lista.dados?.clientes || [];
  const id = params.get('cliente') || '';
  const cliente = clientes.find((c) => c.id === id) || null;
  const escolher = (novo) => {
    const p = new URLSearchParams(params);
    if (novo) p.set('cliente', novo);
    else p.delete('cliente');
    setParams(p, { replace: true });
  };
  return { clientes, cliente, id, escolher, carregando: lista.carregando, erro: lista.erro, recarregar: lista.recarregar };
}

export function SeletorCliente({ escolha }) {
  const { clientes, id, escolher, carregando } = escolha;
  return (
    <div className="seletor-cliente">
      <Seletor
        rotulo="Cliente"
        value={id}
        disabled={carregando}
        onChange={(e) => escolher(e.target.value)}
        opcoes={[{ valor: '', rotulo: carregando ? 'Carregando…' : 'Escolha um cliente' }, ...clientes.map((c) => ({ valor: c.id, rotulo: c.nome_empresa }))]}
      />
    </div>
  );
}
