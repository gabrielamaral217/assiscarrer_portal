import type { Profile, UserRole } from "@/lib/types/database";

/** Módulos do portal. Um módulo = uma área do menu e um grupo de rotas. */
export type Modulo =
  | "dashboard"
  | "crm"
  | "propostas"
  | "analytics"
  | "relatorios"
  | "whatsapp"
  | "projetos"
  | "fila"
  | "drive"
  | "admin";

/** Matriz de acesso por módulo. Módulo puro: serve ao menu e à guarda das rotas. */
export const ACCESS_MATRIX: Record<Modulo, UserRole[]> = {
  dashboard: ["admin", "marketing", "arquiteta"],
  crm: ["admin", "marketing"],
  propostas: ["admin", "marketing"],
  analytics: ["admin", "marketing"],
  relatorios: ["admin", "marketing"],
  whatsapp: ["admin", "marketing"],
  projetos: ["admin", "marketing", "arquiteta"],
  fila: ["admin", "marketing", "arquiteta"],
  drive: ["admin", "marketing", "arquiteta"],
  admin: ["admin"],
};

export function canAccess(role: UserRole, modulo: Modulo): boolean {
  return ACCESS_MATRIX[modulo].includes(role);
}

/**
 * O que fazer com quem acabou de autenticar. Sem perfil ou com `ativo = false`
 * a pessoa sai com o aviso de acesso desativado; nunca cai numa tela em branco.
 */
export function destinoAposLogin(
  perfil: Pick<Profile, "ativo"> | null,
): "portal" | "desativado" {
  return perfil?.ativo ? "portal" : "desativado";
}

/** Criar, editar e excluir projeto: só admin e marketing (espelha o RLS de `projects`). */
export function canEditarProjeto(role: UserRole): boolean {
  return role === "admin" || role === "marketing";
}
