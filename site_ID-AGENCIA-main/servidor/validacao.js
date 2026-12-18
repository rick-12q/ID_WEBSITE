// Validação dos dados que chegam do navegador. O banco valida de novo (CHECKs e funções);
// aqui o objetivo é recusar cedo e devolver mensagens claras.

export class ErroValidacao extends Error {
  constructor(campo, mensagem) {
    super(mensagem);
    this.campo = campo;
  }
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATA = /^\d{4}-\d{2}-\d{2}$/;
const EMAIL = /^[^\s@<>()[\]\\,;:"]{1,64}@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/;

// Remove caracteres de controle (exceto quebra de linha e tab) e normaliza.
export function limparTexto(v) {
  return String(v)
    .normalize('NFC')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u202A-\u202E\u2066-\u2069]/g, '')
    .trim();
}

export const v = {
  texto(campo, valor, { obrigatorio = false, max = 200, min = 0, rotulo = campo, multilinha = false } = {}) {
    if (valor === undefined || valor === null || valor === '') {
      if (obrigatorio) throw new ErroValidacao(campo, `Preencha ${rotulo}.`);
      return null;
    }
    if (typeof valor !== 'string' && typeof valor !== 'number') throw new ErroValidacao(campo, `${rotulo} inválido.`);
    let t = limparTexto(valor);
    if (!multilinha) t = t.replace(/\s+/g, ' ');
    if (!t) {
      if (obrigatorio) throw new ErroValidacao(campo, `Preencha ${rotulo}.`);
      return null;
    }
    if (t.length > max) throw new ErroValidacao(campo, `${rotulo}: no máximo ${max} caracteres.`);
    if (t.length < min) throw new ErroValidacao(campo, `${rotulo}: no mínimo ${min} caracteres.`);
    return t;
  },
  email(campo, valor, { obrigatorio = false, rotulo = 'o e-mail' } = {}) {
    const t = v.texto(campo, valor, { obrigatorio, max: 254, rotulo });
    if (t === null) return null;
    const e = t.toLowerCase();
    if (!EMAIL.test(e)) throw new ErroValidacao(campo, 'E-mail inválido.');
    return e;
  },
  telefone(campo, valor) {
    const t = v.texto(campo, valor, { max: 40, rotulo: 'o telefone' });
    if (t === null) return null;
    if (!/^[0-9+()\s.-]{8,40}$/.test(t)) throw new ErroValidacao(campo, 'Telefone inválido.');
    return t;
  },
  cor(campo, valor) {
    if (valor === undefined || valor === null || valor === '') return null;
    const t = String(valor).trim();
    if (!/^#[0-9A-Fa-f]{6}$/.test(t)) throw new ErroValidacao(campo, 'Cor no formato #RRGGBB.');
    return t.toUpperCase();
  },
  instagram(campo, valor) {
    if (valor === undefined || valor === null || valor === '') return null;
    const t = String(valor).trim().replace(/^@/, '').replace(/^https?:\/\/(www\.)?instagram\.com\//i, '').replace(/\/.*$/, '');
    if (!/^[A-Za-z0-9._]{1,30}$/.test(t)) throw new ErroValidacao(campo, 'Instagram inválido (use só o @).');
    return t;
  },
  uuid(campo, valor, { obrigatorio = true } = {}) {
    if (!valor) {
      if (obrigatorio) throw new ErroValidacao(campo, 'Identificador ausente.');
      return null;
    }
    if (typeof valor !== 'string' || !UUID.test(valor)) throw new ErroValidacao(campo, 'Identificador inválido.');
    return valor.toLowerCase();
  },
  data(campo, valor, { obrigatorio = false, rotulo = 'a data' } = {}) {
    if (!valor) {
      if (obrigatorio) throw new ErroValidacao(campo, `Informe ${rotulo}.`);
      return null;
    }
    if (typeof valor !== 'string' || !DATA.test(valor)) throw new ErroValidacao(campo, `${rotulo} inválida.`);
    const d = new Date(`${valor}T00:00:00Z`);
    if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== valor) throw new ErroValidacao(campo, `${rotulo} inválida.`);
    const ano = d.getUTCFullYear();
    if (ano < 2000 || ano > 2100) throw new ErroValidacao(campo, `${rotulo} fora do intervalo.`);
    return valor;
  },
  mes(campo, valor, { obrigatorio = true } = {}) {
    if (!valor) {
      if (obrigatorio) throw new ErroValidacao(campo, 'Informe o mês.');
      return null;
    }
    const t = String(valor);
    const m = /^(\d{4})-(\d{2})(?:-01)?$/.exec(t);
    if (!m || +m[2] < 1 || +m[2] > 12 || +m[1] < 2000 || +m[1] > 2100) throw new ErroValidacao(campo, 'Mês inválido.');
    return `${m[1]}-${m[2]}-01`;
  },
  horario(campo, valor) {
    if (!valor) return null;
    if (typeof valor !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(valor)) throw new ErroValidacao(campo, 'Horário inválido (HH:MM).');
    return valor;
  },
  opcao(campo, valor, opcoes, { obrigatorio = true, rotulo = campo } = {}) {
    if (valor === undefined || valor === null || valor === '') {
      if (obrigatorio) throw new ErroValidacao(campo, `Escolha ${rotulo}.`);
      return null;
    }
    if (!opcoes.includes(valor)) throw new ErroValidacao(campo, `${rotulo} inválido.`);
    return valor;
  },
  inteiro(campo, valor, { min = 0, max = 2_000_000_000, obrigatorio = false, rotulo = campo } = {}) {
    if (valor === undefined || valor === null || valor === '') {
      if (obrigatorio) throw new ErroValidacao(campo, `Informe ${rotulo}.`);
      return null;
    }
    const n = typeof valor === 'number' ? valor : Number(String(valor).replace(/\./g, ''));
    if (!Number.isInteger(n) || n < min || n > max) throw new ErroValidacao(campo, `${rotulo}: número inteiro entre ${min} e ${max}.`);
    return n;
  },
  booleano(campo, valor) {
    if (typeof valor !== 'boolean') throw new ErroValidacao(campo, 'Valor inválido.');
    return valor;
  },
};

// Detecta o tipo real da imagem pelos primeiros bytes (não confia no nome nem no content-type).
export function tipoDeImagem(bytes) {
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 && bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a) {
    return { tipo: 'image/png', ext: 'png' };
  }
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return { tipo: 'image/jpeg', ext: 'jpg' };
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
    bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
  ) {
    return { tipo: 'image/webp', ext: 'webp' };
  }
  return null;
}

// Senha temporária forte, sem caracteres ambíguos. Ex.: Kq7m-Xr4t-9Pw2-Hb6n
export function senhaTemporaria() {
  const alfabeto = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  const limite = 256 - (256 % alfabeto.length);
  const saida = [];
  while (saida.length < 16) {
    const b = crypto.getRandomValues(new Uint8Array(32));
    for (const x of b) if (x < limite && saida.length < 16) saida.push(alfabeto[x % alfabeto.length]);
  }
  // Garante maiúscula, minúscula e número (o hífen é o símbolo), para passar nos requisitos do Supabase.
  if (!saida.some((c) => /[A-Z]/.test(c))) saida[0] = 'K';
  if (!saida.some((c) => /[a-z]/.test(c))) saida[1] = 'm';
  if (!saida.some((c) => /[0-9]/.test(c))) saida[2] = '7';
  return [0, 4, 8, 12].map((i) => saida.slice(i, i + 4).join('')).join('-');
}
