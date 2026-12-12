const MAX_NIVEIS = 20;

/**
 * Sobe pelos parents de `folderId` até achar `raiz` (true) ou esgotar (false).
 * Visita cada pasta uma vez (ciclo termina) e para em 20 níveis.
 */
export async function dentroDaRaiz(
  folderId: string,
  raiz: string,
  pais: (id: string) => Promise<string[]>,
): Promise<boolean> {
  const vistos = new Set<string>();
  let nivel = [folderId];
  for (let i = 0; i <= MAX_NIVEIS && nivel.length; i++) {
    const proximo: string[] = [];
    for (const id of nivel) {
      if (id === raiz) return true;
      if (vistos.has(id)) continue;
      vistos.add(id);
      if (i < MAX_NIVEIS) proximo.push(...(await pais(id)));
    }
    nivel = proximo;
  }
  return false;
}
