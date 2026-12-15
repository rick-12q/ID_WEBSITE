import { useRef, useState } from 'react';
import { contato, formulario, linkInstagram, linkWhatsApp } from '../content.js';
import { Button, externo, Icon, Title } from './ui.jsx';

const vazio = { nome: '', empresa: '', segmento: '', instagram: '', faturamento: '', objetivo: '' };
const avisos = {
  nome: 'Escreva o seu nome.',
  empresa: 'Escreva o nome da empresa.',
  segmento: 'Escolha um segmento.',
  instagram: 'Escreva o @ da empresa.',
  faturamento: 'Escolha uma faixa.',
  objetivo: 'Escolha uma opção.',
};

function mensagem(d) {
  const objetivo = formulario.objetivos.find((o) => o.valor === d.objetivo)?.label ?? d.objetivo;
  return [
    'Oi, ID! Vim pelo site e quero conversar com vocês.',
    '',
    `Nome: ${d.nome}`,
    `Empresa: ${d.empresa}`,
    `Segmento: ${d.segmento}`,
    `Instagram: @${d.instagram.trim().replace(/^@/, '')}`,
    `Faturamento: ${d.faturamento}`,
    `O que procuro: ${objetivo}`,
  ].join('\n');
}

// Quem chega de "Para quem" já traz o segmento no endereço
function inicial() {
  const s = new URLSearchParams(window.location.search).get('segmento');
  return { ...vazio, segmento: formulario.segmentos.includes(s) ? s : '' };
}

export default function Contato() {
  const [dados, setDados] = useState(inicial);
  const [erros, setErros] = useState({});
  const [link, setLink] = useState('');
  const form = useRef(null);

  const set = (campo) => (e) => {
    setDados((d) => ({ ...d, [campo]: e.target.value }));
    setErros((er) => ({ ...er, [campo]: undefined }));
  };

  const enviar = (e) => {
    e.preventDefault();
    const faltando = Object.keys(dados).filter((k) => !dados[k].trim());
    if (faltando.length) {
      setErros(Object.fromEntries(faltando.map((k) => [k, avisos[k]])));
      form.current.querySelector(`[name="${faltando[0]}"]`)?.focus();
      return;
    }
    const url = linkWhatsApp(mensagem(dados));
    setLink(url);
    window.open(url, '_blank', 'noopener');
  };

  const atributos = (nome) => ({
    name: nome,
    value: dados[nome],
    onChange: set(nome),
    'aria-invalid': !!erros[nome],
    'aria-describedby': erros[nome] ? `erro-${nome}` : undefined,
  });
  const erro = (nome) =>
    erros[nome] && (
      <span className="campo-erro" id={`erro-${nome}`}>
        {erros[nome]}
      </span>
    );

  const campo = (nome, label, props) => (
    <div className="campo">
      <label>
        <span>{label}</span>
        <input {...atributos(nome)} {...props} />
      </label>
      {erro(nome)}
    </div>
  );

  const select = (nome, label, opcoes) => (
    <div className="campo">
      <label>
        <span>{label}</span>
        <select {...atributos(nome)}>
          <option value="" disabled>
            Selecione
          </option>
          {opcoes.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
      </label>
      {erro(nome)}
    </div>
  );

  return (
    <div className="tela contato">
      <div className="contato-direto">
        <div>
          <Title text={formulario.titulo} />
          <p className="corrido entra">{formulario.texto}</p>
        </div>
        <div className="canais entra">
          <a className="canal canal-whats" href={linkWhatsApp()} {...externo}>
            <Icon name="whatsapp" size={34} />
            <span>
              <small>WhatsApp</small>
              {contato.whatsappTexto}
            </span>
          </a>
          <a className="canal canal-insta" href={linkInstagram} {...externo}>
            <Icon name="instagram" size={34} />
            <span>
              <small>Instagram</small>@{contato.instagram}
            </span>
          </a>
        </div>
      </div>

      {link ? (
        <div className="form ok" role="status">
          <h2>Falta só enviar.</h2>
          <p>A sua mensagem está pronta no WhatsApp da ID. Se ele não abriu, toque no botão.</p>
          <Button href={link} icon="whatsapp" {...externo}>
            Abrir o WhatsApp
          </Button>
          <button className="texto-btn" onClick={() => setLink('')}>
            Editar meus dados
          </button>
        </div>
      ) : (
        <form className="form entra" ref={form} onSubmit={enviar} noValidate>
          <h2>{formulario.intro}</h2>
          {campo('nome', 'Seu nome', { autoComplete: 'name' })}
          {campo('empresa', 'Empresa', { autoComplete: 'organization' })}
          {select('segmento', 'Segmento', formulario.segmentos)}
          {campo('instagram', 'Instagram da empresa', { placeholder: '@suaempresa', autoCapitalize: 'none', spellCheck: false })}
          <div className="largo">{select('faturamento', 'Faturamento mensal', formulario.faturamento)}</div>
          <fieldset className="campo largo">
            <legend>O que você procura?</legend>
            <div className="opcoes">
              {formulario.objetivos.map((o) => (
                <label key={o.valor}>
                  <input
                    type="radio"
                    name="objetivo"
                    value={o.valor}
                    checked={dados.objetivo === o.valor}
                    onChange={set('objetivo')}
                    aria-describedby={erros.objetivo ? 'erro-objetivo' : undefined}
                  />
                  <span>{o.label}</span>
                </label>
              ))}
            </div>
            {erro('objetivo')}
          </fieldset>
          <Button type="submit" icon="whatsapp" className="largo">
            {formulario.botao}
          </Button>
        </form>
      )}
    </div>
  );
}
