export const SENHA_MIN = 6;

/** Valida a senha no cliente; o banco repete a regra. Retorna a mensagem de erro ou null. */
export function validarSenha(senha: string): string | null {
  return senha.length < SENHA_MIN ? `A senha precisa ter ao menos ${SENHA_MIN} caracteres.` : null;
}
