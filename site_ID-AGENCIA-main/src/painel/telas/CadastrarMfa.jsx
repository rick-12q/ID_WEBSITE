import { Check, Copy, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useSessao } from '../App.jsx';
import { api } from '../api.js';
import { Aviso, Botao, Campo, Carregando } from '../ui.jsx';
import Moldura from './Moldura.jsx';

export default function CadastrarMfa() {
  const { avancar, sair } = useSessao();
  const [fator, setFator] = useState(null);
  const [erro, setErro] = useState('');
  const [codigo, setCodigo] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [copiado, setCopiado] = useState(false);

  useEffect(() => {
    let ativo = true;
    api('mfa/cadastrar', { metodo: 'POST' })
      .then((f) => ativo && setFator(f))
      .catch((f) => ativo && setErro(f.message));
    return () => {
      ativo = false;
    };
  }, []);

  async function confirmar(e) {
    e.preventDefault();
    setErro('');
    setEnviando(true);
    try {
      avancar(await api('mfa/verificar', { metodo: 'POST', corpo: { codigo, fator_id: fator.fator_id } }));
    } catch (falha) {
      setErro(falha.message);
      setCodigo('');
    } finally {
      setEnviando(false);
    }
  }

  async function copiar() {
    try {
      await navigator.clipboard.writeText(fator.segredo);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      setCopiado(false);
    }
  }

  return (
    <Moldura
      etapa="Segurança · obrigatório para a equipe"
      titulo="Ative o *autenticador*."
      texto="Admins entram com senha + um código do celular. Assim, uma senha vazada sozinha não abre o painel."
    >
      {!fator && !erro && <Carregando texto="Preparando o QR code…" />}
      {fator && (
        <form onSubmit={confirmar} className="form" noValidate>
          <ol className="passos">
            <li>Abra um app autenticador (Google Authenticator, Microsoft Authenticator, 1Password…).</li>
            <li>Escaneie o QR code abaixo.</li>
            <li>Digite o código de 6 números que aparece no app.</li>
          </ol>
          {fator.qr_code && <img className="qr" src={fator.qr_code} alt="QR code para cadastrar o autenticador" width="184" height="184" />}
          {fator.segredo && (
            <div className="segredo">
              <span>Sem câmera? Digite a chave:</span>
              <code>{fator.segredo}</code>
              <button type="button" className="botao-icone" onClick={copiar} aria-label="Copiar chave">
                {copiado ? <Check size={16} /> : <Copy size={16} />}
              </button>
            </div>
          )}
          <Campo rotulo="Código do app" inputMode="numeric" autoComplete="one-time-code" maxLength={7} value={codigo} onChange={(e) => setCodigo(e.target.value.replace(/[^\d ]/g, ''))} />
          <Aviso>{erro}</Aviso>
          <Botao type="submit" carregando={enviando} icone={ShieldCheck} className="largo">Ativar e entrar</Botao>
        </form>
      )}
      {erro && !fator && <Aviso>{erro}</Aviso>}
      <button className="texto-link" onClick={() => sair(false)}>Sair e fazer isso depois</button>
    </Moldura>
  );
}
