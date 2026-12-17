import { ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { useSessao } from '../App.jsx';
import { api } from '../api.js';
import { Aviso, Botao, Campo } from '../ui.jsx';
import Moldura from './Moldura.jsx';

export default function VerificarMfa() {
  const { avancar, sair } = useSessao();
  const [codigo, setCodigo] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  async function enviar(e) {
    e.preventDefault();
    setErro('');
    setEnviando(true);
    try {
      avancar(await api('mfa/verificar', { metodo: 'POST', corpo: { codigo } }));
    } catch (falha) {
      setErro(falha.message);
      setCodigo('');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Moldura etapa="Segunda etapa" titulo="Confirme que é *você*." texto="Abra o app autenticador e digite o código de 6 números do Painel ID.">
      <form onSubmit={enviar} className="form" noValidate>
        <Campo rotulo="Código do app" inputMode="numeric" autoComplete="one-time-code" maxLength={7} autoFocus value={codigo} onChange={(e) => setCodigo(e.target.value.replace(/[^\d ]/g, ''))} />
        <Aviso>{erro}</Aviso>
        <Botao type="submit" carregando={enviando} icone={ShieldCheck} className="largo">Confirmar</Botao>
      </form>
      <p className="acesso-ajuda">Perdeu o celular? A outra administradora consegue remover o autenticador para você cadastrar de novo.</p>
      <button className="texto-link" onClick={() => sair(false)}>Sair</button>
    </Moldura>
  );
}
