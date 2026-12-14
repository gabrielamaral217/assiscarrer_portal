import { canAccess } from "@/lib/acesso";
import type { NavItem } from "@/lib/constants";
import type { UserRole } from "@/lib/types/database";

export type ItemMenu = NavItem & { rotulo: string };
export type GrupoMenu = { grupo: string | null; itens: ItemMenu[] };

/**
 * Filtra o menu pelo papel, resolve o rótulo e junta itens consecutivos do mesmo
 * grupo. Grupo sem item visível não aparece.
 */
export function montarMenu(nav: NavItem[], role: UserRole): GrupoMenu[] {
  const saida: GrupoMenu[] = [];
  for (const item of nav) {
    if (!canAccess(role, item.modulo)) continue;
    const grupo = item.grupo ?? null;
    const rotulo = item.labelPorPapel?.[role] ?? item.label;
    const ultimo = saida[saida.length - 1];
    if (grupo !== null && ultimo && ultimo.grupo === grupo) {
      ultimo.itens.push({ ...item, rotulo });
    } else {
      saida.push({ grupo, itens: [{ ...item, rotulo }] });
    }
  }
  return saida;
}
