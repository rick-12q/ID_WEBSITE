import { iconD, iconI, monoAll, monoD, monoI, wordmark } from './logoPaths.js';

const AZUL = '#18334B';
const VERDE = '#566746';
const OFFWHITE = '#F7F6F2';

// Monograma: I azul (Isa) cruzado com o d verde (Duda). Em fundo escuro, uma cor só em off-white.
export function Monogram({ height = 48, onDark = false, title = 'ID' }) {
  return (
    <svg viewBox="359 309 545 752" height={height} width={(height * 545) / 752} role="img" aria-label={title}>
      {onDark ? (
        <path fillRule="evenodd" fill={OFFWHITE} d={monoAll} />
      ) : (
        <>
          <path fillRule="evenodd" fill={VERDE} d={monoD} />
          <path fillRule="evenodd" fill={AZUL} d={monoI} />
        </>
      )}
    </svg>
  );
}

// Ícone de perfil: traço reforçado, sem estrelinha, para tamanhos abaixo de 40px
export function LogoIcon({ height = 32 }) {
  return (
    <svg viewBox="356 306 551 758" height={height} width={(height * 551) / 758} role="img" aria-label="ID">
      <path fillRule="evenodd" fill={VERDE} d={iconD} />
      <path fillRule="evenodd" fill={AZUL} d={iconI} />
    </svg>
  );
}

// Só o "Identidade" da assinatura do rodapé, sem o "AGÊNCIA" miúdo (as letras pequenas entre x 413 e 533, acima de y 327).
const identidade = wordmark
  .split(/(?=M)/)
  .filter((trecho) => {
    const [x, y] = trecho.slice(1).split(/[ A-Z]/).map(Number);
    return !(x > 410 && x < 540 && y < 327);
  })
  .join('');

// "Identidade" dentro de um título: acompanha o tamanho e a cor do texto.
// O verde escreve primeiro e a cor do texto vem logo atrás; com o mouse em cima, o verde volta.
export function Identidade() {
  const svg = { viewBox: '105 193 1016 289' };
  return (
    <span className="identidade">
      <svg {...svg} className="identidade-verde" aria-hidden="true">
        <path fillRule="evenodd" d={identidade} />
      </svg>
      <svg {...svg} className="identidade-tinta" role="img" aria-label="Identidade">
        <path fillRule="evenodd" d={identidade} />
      </svg>
    </span>
  );
}

// Assinatura horizontal "Agência Identidade" (mínimo de 160px de largura)
export function Wordmark({ width = 200, onDark = false, title = 'Agência Identidade' }) {
  return (
    <svg viewBox="105 193 1016 289" width={width} height={(width * 289) / 1016} role="img" aria-label={title}>
      <path fillRule="evenodd" fill={onDark ? OFFWHITE : AZUL} d={wordmark} />
    </svg>
  );
}
