import { KeyRound } from 'lucide-react';
import { useState } from 'react';
import { useSessao } from '../App.jsx';
import { api, esquecerCsrf } from '../api.js';
import { Aviso, Botao, Campo } from '../ui.jsx';
import Moldura from './Moldura.jsx';

export function FormSenha({ aoConcluir, pedirAtual = true }) {
  const [atual, setAtual] = useState('');
  const [nova, setNova] = useState('');
  const [confirma, setConfirma] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  async function enviar(e) {
    e.preventDefault();
    if (nova !== confirma) {
      setErro('A confirmação não bate com a senha nova.');
      return;
    }
    setErro('');
    setEnviando(true);
    try {
      await api('senha', { metodo: 'POST', corpo: { atual, nova } });
      aoConcluir();
    } catch (falha) {
      setErro(falha.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={enviar} className="form" noValidate>
      {pedirAtual && <Campo rotulo="Senha atual" tipo="password" autoComplete="current-password" value={atual} onChange={(e) => setAtual(e.target.value)} />}
      <Campo rotulo="Senha nova" tipo="password" autoComplete="new-password" dica="Pelo menos 10 caracteres, com maiúscula, minúscula, número e símbolo." value={nova} onChange={(e) => setNova(e.target.value)} />
      <Campo rotulo="Repita a senha nova" tipo="password" autoComplete="new-password" value={confirma} onChange={(e) => setConfirma(e.target.value)} />
      <Aviso>{erro}</Aviso>
      <Botao type="submit" carregando={enviando} icone={KeyRound} className="largo">Salvar senha nova</Botao>
    </form>
  );
}

export default function TrocarSenha() {
  const { sair } = useSessao();

  // Depois da troca, todas as sessões caem: a pessoa entra de novo com a senha nova.
  function concluido() {
    esquecerCsrf();
    window.location.assign(`${import.meta.env.BASE_URL}painel/entrar?senha=trocada`);
  }

  return (
    <Moldura etapa="Primeiro acesso" titulo="Crie a sua *senha*." texto="A senha que você recebeu é temporária. Troque por uma só sua antes de continuar.">
      <FormSenha aoConcluir={concluido} pedirAtual={false} />
      <button className="texto-link" onClick={() => sair(false)}>Sair</button>
    </Moldura>
  );
}
