import { CircleAlert, Eye, EyeOff, LoaderCircle } from 'lucide-react';
import { useId, useState } from 'react';

// Título no padrão da marca: Playfair, um trecho em *itálico verde*.
export function Titulo({ texto, nivel = 1, className = '' }) {
  const Tag = `h${nivel}`;
  const partes = texto.split(/(\*[^*]+\*)/);
  return (
    <Tag className={`titulo ${className}`}>
      {partes.map((p, i) => (p.startsWith('*') ? <em key={i}>{p.slice(1, -1)}</em> : p))}
    </Tag>
  );
}

export function Rotulo({ children }) {
  return <span className="rotulo">{children}</span>;
}

export function Botao({ children, variante = 'cheio', carregando = false, icone: Icone, className = '', ...resto }) {
  return (
    <button className={`botao botao-${variante} ${className}`} disabled={carregando || resto.disabled} aria-busy={carregando || undefined} {...resto}>
      {carregando ? <LoaderCircle className="gira" size={18} aria-hidden="true" /> : Icone ? <Icone size={18} aria-hidden="true" /> : null}
      <span>{children}</span>
    </button>
  );
}

export function Campo({ rotulo, erro, dica, tipo = 'text', ...resto }) {
  const id = useId();
  const [visivel, setVisivel] = useState(false);
  const senha = tipo === 'password';
  return (
    <div className={`campo ${erro ? 'campo-erro' : ''}`}>
      <label htmlFor={id}>{rotulo}</label>
      <div className="campo-caixa">
        <input
          id={id}
          type={senha && visivel ? 'text' : tipo}
          aria-invalid={erro ? true : undefined}
          aria-describedby={erro ? `${id}-erro` : dica ? `${id}-dica` : undefined}
          {...resto}
        />
        {senha && (
          <button type="button" className="campo-olho" onClick={() => setVisivel(!visivel)} aria-label={visivel ? 'Ocultar senha' : 'Mostrar senha'}>
            {visivel ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        )}
      </div>
      {erro ? (
        <span className="campo-msg erro" id={`${id}-erro`} role="alert">{erro}</span>
      ) : dica ? (
        <span className="campo-msg" id={`${id}-dica`}>{dica}</span>
      ) : null}
    </div>
  );
}

export function Aviso({ children, tipo = 'erro' }) {
  if (!children) return null;
  return (
    <div className={`aviso aviso-${tipo}`} role={tipo === 'erro' ? 'alert' : 'status'}>
      <CircleAlert size={18} aria-hidden="true" />
      <span>{children}</span>
    </div>
  );
}

export function Carregando({ texto = 'Carregando…' }) {
  return (
    <div className="carregando" role="status">
      <LoaderCircle className="gira" size={22} aria-hidden="true" />
      <span>{texto}</span>
    </div>
  );
}
