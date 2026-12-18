import { CalendarDays, Clapperboard, Gauge, ScrollText, ShieldCheck, Users, Wrench } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useSessao } from '../App.jsx';
import { LogoCliente } from '../componentes.jsx';
import { Botao, Carregando, ErroCarga, Rotulo, Selo, Titulo, dataCurta, numero, useApi } from '../ui.jsx';

const CATEGORIAS = { gravacao: 'Gravação', reuniao: 'Reunião', entrega: 'Entrega', publicacao: 'Publicação', aprovacao: 'Aprovação', revisao: 'Revisão', outro: 'Outro' };

export default function Inicio() {
  const { sessao } = useSessao();
  return sessao.papel === 'admin' ? <InicioAdmin /> : <InicioCliente />;
}

function Indicador({ icone: Icone, rotulo, valor, para, destaque }) {
  const conteudo = (
    <>
      <Icone size={20} aria-hidden="true" />
      <span className="indicador-valor">{numero(valor)}</span>
      <span className="indicador-rotulo">{rotulo}</span>
    </>
  );
  return para ? (
    <Link to={para} className={`indicador ${destaque ? 'destaque' : ''}`}>{conteudo}</Link>
  ) : (
    <div className={`indicador ${destaque ? 'destaque' : ''}`}>{conteudo}</div>
  );
}

function InicioAdmin() {
  const { sessao, confirmarIdentidade } = useSessao();
  const primeiroNome = (sessao.nome || '').split(' ')[0];
  const aal2 = sessao.aal === 'aal2';
  const { dados, erro, carregando, recarregar } = useApi(aal2 ? 'admin/resumo' : null);
  const r = dados?.resumo;
  const uso = dados?.uso;
  const pctUso = uso ? Math.round((uso.requisicoes / uso.limite) * 100) : null;

  return (
    <div className="pagina">
      <header className="pagina-topo">
        <Rotulo>Equipe ID</Rotulo>
        <Titulo texto={primeiroNome ? `Oi, *${primeiroNome}*.` : 'Bem-vinda ao *painel*.'} />
        <p className="pagina-texto">O que está pedindo atenção agora.</p>
      </header>

      {!aal2 && (
        <section className="cartao destaque">
          <ShieldCheck size={22} aria-hidden="true" />
          <Rotulo>Segurança</Rotulo>
          <h2 className="cartao-titulo">Confirme com o código para ver os clientes.</h2>
          <p>O login não pede código. Os dados dos clientes, sim: uma vez por sessão, com o app autenticador.</p>
          <Botao variante="claro" icone={ShieldCheck} onClick={() => confirmarIdentidade()}>Confirmar agora</Botao>
        </section>
      )}

      {aal2 && erro && <ErroCarga erro={erro} aoTentar={recarregar} />}
      {aal2 && carregando && !dados && <Carregando texto="Carregando indicadores…" />}
      {r && (
        <>
          <section className="indicadores">
            <Indicador icone={Clapperboard} rotulo="Vídeos aguardando o cliente" valor={r.conteudos_pendentes} para="/admin/aprovacoes/videos" />
            <Indicador icone={Wrench} rotulo="Vídeos com ajustes pedidos" valor={r.conteudos_ajustes} para="/admin/aprovacoes/videos?status=ajustes" destaque={r.conteudos_ajustes > 0} />
            <Indicador icone={ScrollText} rotulo="Roteiros aguardando o cliente" valor={r.roteiros_pendentes} para="/admin/aprovacoes/roteiros" />
            <Indicador icone={Wrench} rotulo="Roteiros com ajustes pedidos" valor={r.roteiros_ajustes} para="/admin/aprovacoes/roteiros?status=ajustes" destaque={r.roteiros_ajustes > 0} />
            <Indicador icone={CalendarDays} rotulo="Atividades nos próximos 7 dias" valor={r.atividades_semana} para="/admin/cronogramas" />
            <Indicador icone={Users} rotulo="Clientes ativos" valor={r.clientes_ativos} para="/admin/clientes" />
          </section>
          {(r.clientes_sem_acesso > 0 || r.clientes_suspensos > 0) && (
            <p className="nota-inicio">
              {r.clientes_sem_acesso > 0 && <Selo tom="aviso">{r.clientes_sem_acesso} cliente(s) ativo(s) sem acesso</Selo>}{' '}
              {r.clientes_suspensos > 0 && <Selo tom="alerta">{r.clientes_suspensos} suspenso(s)</Selo>}
            </p>
          )}
          <section className="cartoes dois">
            <article className="cartao">
              <Rotulo>Próximos compromissos</Rotulo>
              {r.proximos_compromissos?.length ? (
                <ul className="lista-compacta">
                  {r.proximos_compromissos.map((a) => (
                    <li key={a.id}>
                      <Link to={`/admin/clientes/${a.cliente_id}/cronograma`}>
                        <b>{dataCurta(a.data)}{a.horario ? ` · ${a.horario.slice(0, 5)}` : ''}</b> {a.titulo} <span className="mudo">· {a.nome_empresa}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : <p>Nenhum compromisso agendado.</p>}
            </article>
            <article className="cartao">
              <Rotulo>Atividade recente dos clientes</Rotulo>
              {r.avaliacoes_recentes?.length ? (
                <ul className="lista-compacta">
                  {r.avaliacoes_recentes.map((a) => (
                    <li key={a.id}>
                      <Link to={`/admin/clientes/${a.cliente_id}/${a.tipo === 'conteudo' ? 'conteudo' : 'roteiros'}`}>
                        <b>{a.nome_empresa}</b> {a.decisao === 'aprovado' ? 'aprovou' : 'pediu ajustes em'} “{a.titulo}” <span className="mudo">· {dataCurta(a.criado_em)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : <p>Nenhuma aprovação ou pedido de ajuste ainda.</p>}
            </article>
          </section>
          <section className="cartoes dois">
            <article className="cartao">
              <Gauge size={22} aria-hidden="true" />
              <Rotulo>Consumo do plano gratuito</Rotulo>
              {uso ? (
                <>
                  <h2 className="cartao-titulo">{pctUso}% do limite diário</h2>
                  <div className="medidor" role="img" aria-label={`${pctUso}% usado`}>
                    <span style={{ '--pct': `${Math.min(100, pctUso)}%` }} className={pctUso >= 90 ? 'critico' : pctUso >= 75 ? 'alto' : ''} />
                  </div>
                  <p>{numero(uso.requisicoes)} de {numero(uso.limite)} requisições em {dataCurta(uso.dia)}. Acima de 90%, o painel entra em modo economia.</p>
                </>
              ) : (
                <p>Sem medição ainda. O monitor do Cloudflare registra o consumo a cada hora quando está configurado.</p>
              )}
            </article>
            <article className="cartao">
              <ShieldCheck size={22} aria-hidden="true" />
              <Rotulo>Segurança</Rotulo>
              <h2 className="cartao-titulo">Identidade confirmada</h2>
              <p>Nesta sessão, o código do autenticador já foi confirmado. As ações de administradora estão liberadas.</p>
            </article>
          </section>
        </>
      )}
    </div>
  );
}

function InicioCliente() {
  const { sessao } = useSessao();
  const primeiroNome = (sessao.nome || '').split(' ')[0];
  const { dados, erro, carregando, recarregar } = useApi('cliente/resumo');
  const empresa = useApi('cliente/empresa');
  const r = dados?.resumo;

  return (
    <div className="pagina">
      <header className="pagina-topo">
        <div className="cabeca-cliente">
          {empresa.dados && <LogoCliente cliente={empresa.dados.empresa} tamanho={56} />}
          <div>
            <Rotulo>{empresa.dados?.empresa.nome_empresa || 'Área do cliente'}</Rotulo>
            <Titulo texto={primeiroNome ? `Oi, *${primeiroNome}*.` : 'Bem-vinda ao *painel*.'} />
          </div>
        </div>
        <p className="pagina-texto">Tudo o que a ID está produzindo para você, num lugar só.</p>
      </header>

      {erro && <ErroCarga erro={erro} aoTentar={recarregar} />}
      {carregando && !dados && <Carregando />}
      {r && (
        <>
          <section className="indicadores">
            <Indicador icone={Clapperboard} rotulo="Vídeos para aprovar" valor={r.conteudos_pendentes} para="/cliente/conteudo" destaque={r.conteudos_pendentes > 0} />
            <Indicador icone={ScrollText} rotulo="Roteiros para aprovar" valor={r.roteiros_pendentes} para="/cliente/roteiros" destaque={r.roteiros_pendentes > 0} />
            <Indicador icone={CalendarDays} rotulo="Atividades nos próximos 7 dias" valor={r.atividades_semana} para="/cliente/cronograma" />
            <Indicador icone={Clapperboard} rotulo="Vídeos aprovados" valor={r.conteudos_aprovados} para="/cliente/conteudo" />
            <Indicador icone={Wrench} rotulo="Ajustes solicitados" valor={r.ajustes_solicitados} />
          </section>
          {r.atualizacoes?.length > 0 && (
            <>
              <h2 className="secao-titulo">Atualizações recentes da equipe</h2>
              <ul className="lista-compacta">
                {r.atualizacoes.map((n) => (
                  <li key={n.id}>{n.link ? <Link to={n.link.replace(/^\/painel/, '')}>{n.titulo}</Link> : n.titulo} <span className="mudo">· {dataCurta(n.criado_em)}</span></li>
                ))}
              </ul>
            </>
          )}
          <h2 className="secao-titulo">Próximas atividades</h2>
          {r.proximas_atividades.length ? (
            <ul className="lista-simples">
              {r.proximas_atividades.map((a) => (
                <li key={a.id}>
                  <span className="lista-data">{dataCurta(a.data)}{a.horario ? ` · ${a.horario.slice(0, 5)}` : ''}</span>
                  <span className="lista-titulo">{a.titulo}</span>
                  <Selo>{CATEGORIAS[a.categoria] || a.categoria}</Selo>
                </li>
              ))}
            </ul>
          ) : (
            <p className="pagina-texto">Nada agendado para os próximos dias.</p>
          )}
        </>
      )}
    </div>
  );
}
