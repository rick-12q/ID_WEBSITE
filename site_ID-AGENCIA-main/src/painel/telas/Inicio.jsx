import { CalendarDays, Clapperboard, ScrollText, ShieldCheck } from 'lucide-react';
import { useSessao } from '../App.jsx';
import { Botao, Rotulo, Titulo } from '../ui.jsx';

// Fase 1: o dashboard mostra só o que já é real (a conta e a segurança).
// Os indicadores entram junto com os dados, a partir da Fase 2.
export default function Inicio() {
  const { sessao, confirmarIdentidade } = useSessao();
  const admin = sessao.papel === 'admin';
  const primeiroNome = (sessao.nome || '').split(' ')[0];

  const proximas = admin
    ? [
        { icone: CalendarDays, titulo: 'Clientes e acessos', texto: 'Cadastro de clientes, logos, cores e criação de acesso.', fase: 2 },
        { icone: ScrollText, titulo: 'Cronograma e estratégias', texto: 'Quadro e calendário, Brandbook e Diagnóstico ID.', fase: 3 },
        { icone: Clapperboard, titulo: 'Conteúdo e aprovações', texto: 'Grade mensal, vídeos do Drive e roteiros.', fase: 4 },
      ]
    : [
        { icone: CalendarDays, titulo: 'Cronograma', texto: 'Gravações, reuniões e entregas do mês.', fase: 3 },
        { icone: Clapperboard, titulo: 'Conteúdo mensal', texto: 'A grade do seu Instagram para aprovar.', fase: 4 },
        { icone: ScrollText, titulo: 'Roteiros', texto: 'Leia, comente e aprove os roteiros.', fase: 4 },
      ];

  return (
    <div className="pagina">
      <header className="pagina-topo">
        <Rotulo>{admin ? 'Equipe ID' : 'Área do cliente'}</Rotulo>
        <Titulo texto={primeiroNome ? `Oi, *${primeiroNome}*.` : 'Bem-vinda ao *painel*.'} />
        <p className="pagina-texto">{admin ? 'A fundação do painel está no ar. As próximas áreas entram por fase.' : 'O seu espaço com a ID. As áreas abaixo entram em breve.'}</p>
      </header>

      <section className="cartoes">
        <article className="cartao destaque">
          <ShieldCheck size={22} aria-hidden="true" />
          <Rotulo>Segurança da conta</Rotulo>
          {admin ? (
            sessao.aal === 'aal2' ? (
              <>
                <h2 className="cartao-titulo">Identidade confirmada</h2>
                <p>Nesta sessão, o código do autenticador já foi confirmado. As ações de administradora estão liberadas.</p>
              </>
            ) : (
              <>
                <h2 className="cartao-titulo">Ações protegidas por código</h2>
                <p>O login não pede código. Ao criar, editar ou ver dados de clientes, o painel pede o código do app autenticador uma vez por sessão.</p>
                <Botao variante="claro" icone={ShieldCheck} onClick={() => confirmarIdentidade()}>Confirmar agora</Botao>
              </>
            )
          ) : (
            <>
              <h2 className="cartao-titulo">Senha própria definida</h2>
              <p>Você só vê os dados da sua empresa. Isso é garantido no banco de dados, não só na tela.</p>
            </>
          )}
        </article>
      </section>

      <h2 className="secao-titulo">Chegando nas próximas fases</h2>
      <section className="cartoes tres">
        {proximas.map((p) => (
          <article key={p.titulo} className="cartao em-breve">
            <p.icone size={20} aria-hidden="true" />
            <Rotulo>Fase {p.fase}</Rotulo>
            <h3 className="cartao-titulo">{p.titulo}</h3>
            <p>{p.texto}</p>
          </article>
        ))}
      </section>
    </div>
  );
}
