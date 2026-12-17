import { MonitorSmartphone } from 'lucide-react';
import { useState } from 'react';
import { useSessao } from '../App.jsx';
import { esquecerCsrf } from '../api.js';
import { Aviso, Botao, Rotulo, Titulo } from '../ui.jsx';
import { FormSenha } from './TrocarSenha.jsx';

export default function MinhaConta() {
  const { sessao, sair } = useSessao();
  const [confirmando, setConfirmando] = useState(false);
  const admin = sessao.papel === 'admin';

  function senhaTrocada() {
    esquecerCsrf();
    window.location.assign(`${import.meta.env.BASE_URL}painel/entrar?senha=trocada`);
  }

  return (
    <div className="pagina">
      <header className="pagina-topo">
        <Rotulo>{admin ? 'Configurações' : 'Minha conta'}</Rotulo>
        <Titulo texto="Sua *segurança*." />
      </header>

      <section className="cartoes dois">
        <article className="cartao">
          <h2 className="cartao-titulo">Trocar senha</h2>
          <p>Depois da troca, todos os aparelhos saem e você entra de novo com a senha nova.</p>
          <FormSenha aoConcluir={senhaTrocada} />
        </article>
        <article className="cartao">
          <MonitorSmartphone size={22} aria-hidden="true" />
          <h2 className="cartao-titulo">Sair de todos os aparelhos</h2>
          <p>Use se você entrou num computador que não é seu ou perdeu o celular.</p>
          {confirmando ? (
            <>
              <Aviso tipo="info">Você vai sair aqui também. Confirma?</Aviso>
              <div className="linha-botoes">
                <Botao variante="contorno" onClick={() => setConfirmando(false)}>Cancelar</Botao>
                <Botao onClick={() => sair(true)}>Sair de todos</Botao>
              </div>
            </>
          ) : (
            <Botao variante="contorno" onClick={() => setConfirmando(true)}>Sair de todos os aparelhos</Botao>
          )}
        </article>
      </section>
    </div>
  );
}
