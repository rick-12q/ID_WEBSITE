import { Check, Copy, ShieldCheck, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { api } from './api.js';
import { Aviso, Botao, Campo, Carregando, Titulo } from './ui.jsx';

// Modal de MFA sob demanda. Abre quando uma operação administrativa pede aal2.
//  fator = 'cadastrar' → mostra QR code e confirma o primeiro código;
//  fator = 'verificar' → só pede o código do app.
// Ao confirmar, o servidor eleva a sessão para aal2 e a operação original é repetida.
export default function ConfirmarMfa({ fator, aoConcluir }) {
  const dialogo = useRef(null);
  const [dadosFator, setDadosFator] = useState(null);
  const [codigo, setCodigo] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [copiado, setCopiado] = useState(false);
  const cadastro = fator === 'cadastrar';

  useEffect(() => {
    const d = dialogo.current;
    if (d && !d.open) {
      d.showModal();
      // O showModal() foca o primeiro botão (fechar); o foco vai para o primeiro campo.
      (d.querySelector('[data-autofoco]') || d.querySelector('input:not([type=hidden]):not([type=file]), textarea, select'))?.focus();
    }
    const cancelar = (e) => {
      e.preventDefault();
      aoConcluir(false);
    };
    d?.addEventListener('cancel', cancelar);
    return () => d?.removeEventListener('cancel', cancelar);
  }, [aoConcluir]);

  useEffect(() => {
    if (!cadastro) return;
    let ativo = true;
    api('mfa/cadastrar', { metodo: 'POST', semRepetir: true })
      .then((f) => ativo && setDadosFator(f))
      .catch((f) => ativo && setErro(f.message));
    return () => {
      ativo = false;
    };
  }, [cadastro]);

  async function enviar(e) {
    e.preventDefault();
    setErro('');
    setEnviando(true);
    try {
      const corpo = cadastro ? { codigo, fator_id: dadosFator?.fator_id } : { codigo };
      const r = await api('mfa/verificar', { metodo: 'POST', corpo, semRepetir: true });
      aoConcluir(true, r);
    } catch (falha) {
      setErro(falha.message);
      setCodigo('');
    } finally {
      setEnviando(false);
    }
  }

  async function copiar() {
    try {
      await navigator.clipboard.writeText(dadosFator.segredo);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      setCopiado(false);
    }
  }

  return (
    <dialog ref={dialogo} className="modal" aria-labelledby="titulo-mfa">
      <button type="button" className="modal-fechar" onClick={() => aoConcluir(false)} aria-label="Cancelar">
        <X size={20} />
      </button>
      <div id="titulo-mfa">
        <Titulo nivel={2} texto={cadastro ? 'Ative o *autenticador*.' : 'Confirme com o *código*.'} />
      </div>
      <p className="modal-texto">
        {cadastro
          ? 'Ações de administradora exigem senha + código do celular. Configure uma vez e siga com o que estava fazendo.'
          : 'Esta ação é protegida. Digite o código de 6 números do app autenticador.'}
      </p>
      {cadastro && !dadosFator && !erro && <Carregando texto="Preparando o QR code…" />}
      {(!cadastro || dadosFator) && (
        <form onSubmit={enviar} className="form" noValidate>
          {cadastro && (
            <>
              <ol className="passos">
                <li>Abra um app autenticador (Google Authenticator, Microsoft Authenticator, 1Password…).</li>
                <li>Escaneie o QR code.</li>
                <li>Digite o código de 6 números.</li>
              </ol>
              {dadosFator.qr_code && <img className="qr" src={dadosFator.qr_code} alt="QR code para cadastrar o autenticador" width="184" height="184" />}
              {dadosFator.segredo && (
                <div className="segredo">
                  <span>Sem câmera? Digite a chave:</span>
                  <code>{dadosFator.segredo}</code>
                  <button type="button" className="botao-icone" onClick={copiar} aria-label="Copiar chave">
                    {copiado ? <Check size={16} /> : <Copy size={16} />}
                  </button>
                </div>
              )}
            </>
          )}
          <Campo
            rotulo="Código do app"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={7}
            autoFocus
            value={codigo}
            onChange={(e) => setCodigo(e.target.value.replace(/[^\d ]/g, ''))}
          />
          <Aviso>{erro}</Aviso>
          <Botao type="submit" carregando={enviando} icone={ShieldCheck} className="largo">
            {cadastro ? 'Ativar e continuar' : 'Confirmar'}
          </Botao>
        </form>
      )}
      {cadastro && erro && !dadosFator && <Aviso>{erro}</Aviso>}
    </dialog>
  );
}
