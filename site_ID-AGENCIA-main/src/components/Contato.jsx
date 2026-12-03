import { useState } from 'react';
import { contato, formulario } from '../content.js';
import { Button, Icon, Label, Rich } from './ui.jsx';

const vazio = { nome: '', empresa: '', segmento: '', instagram: '', faturamento: '', objetivo: '' };

function mensagemWhatsApp(d) {
  const objetivo = formulario.objetivos.find((o) => o.valor === d.objetivo)?.label ?? d.objetivo;
  const insta = d.instagram.replace(/^@/, '');
  return [
    'Oi, ID! Vim pelo site e quero conversar com vocês.',
    '',
    `Nome: ${d.nome}`,
    `Empresa: ${d.empresa}`,
    `Segmento: ${d.segmento}`,
    `Instagram: @${insta}`,
    `Faturamento: ${d.faturamento}`,
    `O que procuro: ${objetivo}`,
  ].join('\n');
}

export default function Contato() {
  const [dados, setDados] = useState(vazio);
  const [erros, setErros] = useState({});
  const [link, setLink] = useState('');

  const set = (campo) => (e) => {
    setDados((d) => ({ ...d, [campo]: e.target.value }));
    setErros((er) => ({ ...er, [campo]: undefined }));
  };

  const enviar = (e) => {
    e.preventDefault();
    const faltando = Object.fromEntries(
      Object.entries(dados)
        .filter(([, v]) => !v.trim())
        .map(([k]) => [k, true])
    );
    if (Object.keys(faltando).length) {
      setErros(faltando);
      return;
    }
    const url = `https://wa.me/${contato.whatsapp}?text=${encodeURIComponent(mensagemWhatsApp(dados))}`;
    setLink(url);
    window.open(url, '_blank', 'noopener');
  };

  const campo = (nome, label, props = {}) => (
    <label className={`field ${erros[nome] ? 'has-error' : ''}`}>
      <span className="field-label">{label}</span>
      <input value={dados[nome]} onChange={set(nome)} aria-invalid={!!erros[nome]} {...props} />
    </label>
  );

  const select = (nome, label, opcoes) => (
    <label className={`field ${erros[nome] ? 'has-error' : ''}`}>
      <span className="field-label">{label}</span>
      <select value={dados[nome]} onChange={set(nome)} aria-invalid={!!erros[nome]}>
        <option value="" disabled>
          Selecione
        </option>
        {opcoes.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
    </label>
  );

  return (
    <section className="section contato" id="contato">
      <div className="container contato-box">
        <div className="contato-copy">
          <Label className="label-on-dark">{formulario.label}</Label>
          <h2 className="title title-h2">
            <Rich text={formulario.titulo} />
          </h2>
          <p>{formulario.texto}</p>
          <p className="contato-sign" aria-hidden="true">
            ✦ Vem ser ID
          </p>
        </div>

        <div className="contato-form-wrap">
          {link ? (
            <div className="contato-ok" role="status">
              <span className="contato-ok-icon">
                <Icon name="check" size={28} />
              </span>
              <h3 className="title title-h3">
                <Rich text="Recebido. Agora é com a *gente.*" />
              </h3>
              <p>
                Abrimos o WhatsApp da ID com a sua mensagem pronta. É só enviar por lá que a gente responde e marca a
                conversa com você.
              </p>
              <Button href={link} target="_blank" rel="noopener" arrow>
                Abrir o WhatsApp
              </Button>
              <button className="link-btn" onClick={() => setLink('')}>
                Editar meus dados
              </button>
            </div>
          ) : (
            <form className="form" onSubmit={enviar} noValidate>
              <div className="form-row">
                {campo('nome', 'Seu nome', { autoComplete: 'name' })}
                {campo('empresa', 'Empresa', { autoComplete: 'organization' })}
              </div>
              <div className="form-row">
                {select('segmento', 'Segmento', formulario.segmentos)}
                {campo('instagram', 'Instagram da empresa', { placeholder: '@suaempresa' })}
              </div>
              {select('faturamento', 'Faturamento mensal', formulario.faturamento)}

              <fieldset className={`field ${erros.objetivo ? 'has-error' : ''}`}>
                <legend className="field-label">O que você procura?</legend>
                <div className="choices">
                  {formulario.objetivos.map((o) => (
                    <label key={o.valor} className={`choice ${dados.objetivo === o.valor ? 'is-checked' : ''}`}>
                      <input
                        type="radio"
                        name="objetivo"
                        value={o.valor}
                        checked={dados.objetivo === o.valor}
                        onChange={set('objetivo')}
                      />
                      <strong>{o.label}</strong>
                      <span>{o.detalhe}</span>
                    </label>
                  ))}
                </div>
              </fieldset>

              {Object.keys(erros).some((k) => erros[k]) && (
                <p className="form-erro" role="alert">
                  Falta preencher alguns campos para a gente entender o seu momento.
                </p>
              )}

              <Button type="submit" arrow>
                {formulario.botao}
              </Button>
              <p className="form-aviso">{formulario.aviso}</p>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
