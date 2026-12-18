import { ArrowRight } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useSessao } from '../App.jsx';
import { api } from '../api.js';
import { Aviso, Botao, Campo } from '../ui.jsx';
import Moldura from './Moldura.jsx';

export const CHAVE_TURNSTILE = import.meta.env.VITE_TURNSTILE_SITE_KEY;

export default function Entrar() {
  const { avancar } = useSessao();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [exigeTurnstile, setExigeTurnstile] = useState(false);
  const turnstile = useTurnstile(exigeTurnstile);
  const [params] = useSearchParams();
  const senhaTrocada = params.get('senha') === 'trocada';

  async function enviar(e) {
    e.preventDefault();
    if (!email.trim() || !senha) {
      setErro('Preencha e-mail e senha.');
      return;
    }
    if (exigeTurnstile && !turnstile.token) {
      setErro('Confirme que você não é um robô.');
      return;
    }
    setErro('');
    setEnviando(true);
    try {
      const s = await api('login', { metodo: 'POST', corpo: { email, senha, turnstile: turnstile.token || undefined } });
      avancar(s);
    } catch (falha) {
      setErro(falha.message);
      if (falha.dados?.exige_turnstile) setExigeTurnstile(true);
      turnstile.reiniciar();
      setSenha('');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Moldura titulo="Entre no seu *painel*." texto="Cronograma, conteúdos, roteiros e aprovações da ID, num lugar só.">
      {senhaTrocada && <Aviso tipo="ok">Senha trocada. Entre com a senha nova.</Aviso>}
      <form onSubmit={enviar} noValidate className="form">
        <Campo rotulo="E-mail" tipo="email" autoComplete="username" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} autoFocus />
        <Campo rotulo="Senha" tipo="password" autoComplete="current-password" value={senha} onChange={(e) => setSenha(e.target.value)} />
        {exigeTurnstile && (
          <div className="turnstile">
            {CHAVE_TURNSTILE ? <div ref={turnstile.ref} /> : <Aviso>Verificação anti-robô não configurada. Fale com a equipe da ID.</Aviso>}
          </div>
        )}
        <Aviso>{erro}</Aviso>
        <Botao type="submit" carregando={enviando} icone={ArrowRight} className="largo">Entrar</Botao>
      </form>
      <p className="aviso-privacidade">Usamos só um cookie essencial de sessão, sem rastreadores. <Link to="/politica-de-privacidade">Política de privacidade</Link>.</p>
      <p className="acesso-ajuda">Ainda não tem acesso? <Link to="/cadastro">Criar conta</Link></p>
      <p className="acesso-ajuda">Esqueceu a senha? Fale com a equipe da ID: a gente gera uma senha temporária para você.</p>
    </Moldura>
  );
}

// Carrega o Turnstile só quando o servidor pede (a partir da 3ª tentativa errada).
export function useTurnstile(ativo) {
  const ref = useRef(null);
  const widget = useRef(null);
  const [token, setToken] = useState('');

  useEffect(() => {
    if (!ativo || !CHAVE_TURNSTILE) return;
    let cancelado = false;
    carregarScript().then(() => {
      if (cancelado || !ref.current || widget.current != null) return;
      widget.current = window.turnstile.render(ref.current, {
        sitekey: CHAVE_TURNSTILE,
        language: 'pt-br',
        callback: setToken,
        'expired-callback': () => setToken(''),
        'error-callback': () => setToken(''),
      });
    });
    return () => {
      cancelado = true;
    };
  }, [ativo]);

  return {
    ref,
    token,
    reiniciar() {
      setToken('');
      if (widget.current != null) window.turnstile?.reset(widget.current);
    },
  };
}

let promessaScript;
function carregarScript() {
  promessaScript ??= new Promise((ok, falha) => {
    const s = document.createElement('script');
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    s.async = true;
    s.onload = ok;
    s.onerror = falha;
    document.head.appendChild(s);
  });
  return promessaScript;
}
