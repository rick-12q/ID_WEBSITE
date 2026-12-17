// Regras de senha nova. Simples e explicáveis para o cliente.
const COMUNS = new Set([
  '1234567890', '12345678910', 'senha12345', 'senha123456', 'qwertyuiop', 'password123',
  'abcdefghij', '0123456789', 'aaaaaaaaaa', 'agenciaid123', 'idagencia123',
]);

export function problemaNaSenha(senha, email = '') {
  if (typeof senha !== 'string') return 'Digite uma senha.';
  if (senha.length < 10) return 'Use pelo menos 10 caracteres.';
  if (senha.length > 128) return 'Use no máximo 128 caracteres.';
  if (COMUNS.has(senha.toLowerCase())) return 'Essa senha é muito comum. Escolha outra.';
  if (/^(.)\1+$/.test(senha)) return 'Não use um único caractere repetido.';
  const usuario = String(email).split('@')[0].toLowerCase();
  if (usuario.length >= 4 && senha.toLowerCase().includes(usuario)) return 'Não use o seu e-mail na senha.';
  return null;
}
