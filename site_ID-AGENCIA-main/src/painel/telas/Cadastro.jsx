// Cadastro feito pelo próprio cliente. A conta fica aguardando a aprovação da equipe da ID.
import { Clock3, RefreshCw, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useSessao } from '../App.jsx';
import { api } from '../api.js';
import { Aviso, Botao, Campo } from '../ui.jsx';
import { CHAVE_TURNSTILE, useTurnstile } from './Entrar.jsx';
import Moldura from './Moldura.jsx';

export default function Cadastro() {
  const { avancar } = useSessao();
  const [f, setF] = useState({ nome: '', empresa: '', email: '', telefone: '', senha: '', confirma: '' });
  const [erro, setErro] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const turnstile = useTurnstile(Boolean(CHAVE_TURNSTILE));
  const campo = (k) => ({ value: f[k], onChange: (e) => setF({ ...f, [k]: e.target.value }) });
  const erroDe = (k) => (erro?.dados?.campo === k ? erro.message : undefined);

  async function enviar(e) {
    e.preventDefault();
    setErro(null);
    if (f.senha !== f.confirma) return setErro({ message: 'A confirmação não bate com a senha.', dados: { campo: 'confirma' } });
    if (CHAVE_TURNSTILE && !turnstile.token) return setErro({ message: 'Confirme que você não é um robô.', dados: {} });
    setEnviando(true);
    try {
      const { confirma, ...corpo } = f;
      const s = await api('cadastro', { metodo: 'POST', corpo: { ...corpo, turnstile: turnstile.token || undefined } });
      avancar(s);
    } catch (falha) {
      setErro(falha);
      turnstile.reiniciar();
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Moldura titulo="Crie seu acesso." texto="Preencha seus dados. A equipe da ID confere e libera o painel para a sua empresa.">
      <form className="form" onSubmit={enviar} noValidate>
        <Campo rotulo="Seu nome" autoComplete="name" maxLength={120} erro={erroDe('nome')} {...campo('nome')} />
        <Campo rotulo="Empresa" autoComplete="organization" maxLength={160} erro={erroDe('empresa')} {...campo('empresa')} />
        <Campo rotulo="E-mail" tipo="email" autoComplete="email" maxLength={254} erro={erroDe('email')} {...campo('email')} />
        <Campo rotulo="WhatsApp (opcional)" tipo="tel" autoComplete="tel" maxLength={40} erro={erroDe('telefone')} {...campo('telefone')} />
        <Campo rotulo="Senha" tipo="password" autoComplete="new-password" dica="Pelo menos 10 caracteres, com maiúscula, minúscula, número e símbolo." erro={erroDe('senha')} {...campo('senha')} />
        <Campo rotulo="Repita a senha" tipo="password" autoComplete="new-password" erro={erroDe('confirma')} {...campo('confirma')} />
        {CHAVE_TURNSTILE && <div className="turnstile"><div ref={turnstile.ref} /></div>}
        {erro && !['nome', 'empresa', 'email', 'telefone', 'senha', 'confirma'].includes(erro.dados?.campo) && <Aviso>{erro.message}</Aviso>}
        <Botao type="submit" carregando={enviando} icone={UserPlus} className="largo">Criar conta</Botao>
      </form>
      <p className="acesso-ajuda">Já tem acesso? <Link to="/entrar">Entrar</Link></p>
    </Moldura>
  );
}

export function Aguardando() {
  const { sessao, recarregar, sair } = useSessao();
  const [verificando, setVerificando] = useState(false);
  return (
    <Moldura titulo="Cadastro recebido." texto={`Oi${sessao?.nome ? `, ${sessao.nome.split(' ')[0]}` : ''}. A equipe da ID vai conferir e liberar o painel${sessao?.empresa ? ` da ${sessao.empresa}` : ''}. Você não precisa fazer mais nada.`}>
      <div className="aguardando">
        <Clock3 size={28} aria-hidden="true" />
        <p>Assim que o acesso for aprovado, é só entrar de novo com o seu e-mail e senha.</p>
      </div>
      <Botao
        variante="contorno"
        icone={RefreshCw}
        carregando={verificando}
        className="largo"
        onClick={async () => {
          setVerificando(true);
          await recarregar();
          setVerificando(false);
        }}
      >
        Verificar agora
      </Botao>
      <button className="texto-link" onClick={() => sair(false)}>Sair</button>
    </Moldura>
  );
}
