const MAX_NIVEIS = 20;

/**
 * Sobe pelos parents de `folderId` (busca em largura) e devolve o caminho
 * confirmado até `raiz`, da raiz até `folderId` (ambos incluídos), ou null se
 * a raiz não for alcançada. Cada pasta é visitada uma vez (ciclo termina) e a
 * subida para em 20 níveis. Só entram no caminho pastas da cadeia que chega à raiz.
 */
export async function caminhoAteRaiz(
  folderId: string,
  raiz: string,
  pais: (id: string) => Promise<string[]>,
): Promise<string[] | null> {
  const filho = new Map<string, string | null>([[folderId, null]]); // id -> quem o descobriu
  let nivel = [folderId];
  for (let i = 0; i <= MAX_NIVEIS && nivel.length; i++) {
    const proximo: string[] = [];
    for (const id of nivel) {
      if (id === raiz) {
        const caminho: string[] = [];
        for (let c: string | null | undefined = id; c; c = filho.get(c)) caminho.push(c);
        return caminho;
      }
      if (i === MAX_NIVEIS) continue;
      for (const p of await pais(id)) {
        if (filho.has(p)) continue;
        filho.set(p, id);
        proximo.push(p);
      }
    }
    nivel = proximo;
  }
  return null;
}

export async function dentroDaRaiz(
  folderId: string,
  raiz: string,
  pais: (id: string) => Promise<string[]>,
): Promise<boolean> {
  return (await caminhoAteRaiz(folderId, raiz, pais)) !== null;
}
