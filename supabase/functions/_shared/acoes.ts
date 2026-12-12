/** Procura a ação só entre as chaves próprias da tabela (nada de "constructor" etc.). */
export function buscarAcao<T>(acoes: Record<string, T>, nome: string): T | undefined {
  if (!Object.hasOwn(acoes, nome)) return undefined;
  const h = acoes[nome];
  return typeof h === "function" ? h : undefined;
}
