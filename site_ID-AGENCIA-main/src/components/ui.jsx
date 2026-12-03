import { createElement, useEffect, useRef, useState } from 'react';

// "Texto com *destaque*" -> Playfair Regular com o trecho entre asteriscos em Italic
export function Rich({ text }) {
  return text.split(/(\*[^*]+\*)/).map((part, i) =>
    part.startsWith('*') && part.endsWith('*') ? <em key={i}>{part.slice(1, -1)}</em> : part
  );
}

export function Title({ as = 'h2', text, className = '', ...rest }) {
  return createElement(as, { className: `title title-${as} ${className}`, ...rest }, <Rich text={text} />);
}

export function Label({ children, className = '' }) {
  return <span className={`label ${className}`}>{children}</span>;
}

export function Button({ variant = 'primary', href, children, arrow, ...rest }) {
  const Tag = href ? 'a' : 'button';
  return (
    <Tag className={`btn btn-${variant}`} href={href} {...rest}>
      {children}
      {arrow && <Icon name="arrow" size={18} />}
    </Tag>
  );
}

export function Tag({ variant = 'outline', children }) {
  return <span className={`tag tag-${variant}`}>{children}</span>;
}

// Ícones: traço fino 1,5px, cantos arredondados, uma cor só
const icons = {
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  instagram: (
    <>
      <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.2" cy="6.8" r=".6" />
    </>
  ),
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  pin: (
    <>
      <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0113 0c0 5.4-6.5 11-6.5 11z" />
      <circle cx="12" cy="10" r="2.3" />
    </>
  ),
  play: <path d="M8 5.5v13l10.5-6.5L8 5.5z" />,
};

export function Icon({ name, size = 20 }) {
  return (
    <svg
      className="icon"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {icons[name]}
    </svg>
  );
}

// Espaço reservado para foto real (bastidor das sócias). Quando houver src, mostra a imagem.
export function Photo({ src, alt = '', tone = 'azul', caption, className = '', children }) {
  return (
    <div className={`photo photo-${tone} ${className}`}>
      {src ? (
        <img src={src} alt={alt} loading="lazy" />
      ) : (
        <span className="photo-ph" aria-hidden="true">
          {caption}
        </span>
      )}
      {children}
    </div>
  );
}

// Entrada suave ao rolar a página (desligada com prefers-reduced-motion via CSS)
export function Reveal({ as = 'div', className = '', delay = 0, children, ...rest }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || !('IntersectionObserver' in window)) {
      setVisible(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          io.disconnect();
        }
      },
      { rootMargin: '0px 0px -10% 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return createElement(
    as,
    {
      ref,
      className: `reveal ${visible ? 'is-visible' : ''} ${className}`,
      style: delay ? { transitionDelay: `${delay}ms` } : undefined,
      ...rest,
    },
    children
  );
}
