import { describe, expect, it } from "vitest";
import { canAccess, canEditarProjeto, destinoAposLogin, type Modulo } from "@/lib/acesso";

describe("canAccess", () => {
  it("arquiteta só entra nos módulos de trabalho", () => {
    expect(canAccess("arquiteta", "crm")).toBe(false);
    expect(canAccess("arquiteta", "projetos")).toBe(true);
    expect(canAccess("arquiteta", "fila")).toBe(true);
    expect(canAccess("arquiteta", "drive")).toBe(true);
    expect(canAccess("arquiteta", "admin")).toBe(false);
  });

  it("marketing não administra", () => {
    expect(canAccess("marketing", "admin")).toBe(false);
    expect(canAccess("marketing", "crm")).toBe(true);
    expect(canAccess("marketing", "analytics")).toBe(true);
  });

  it("admin entra em tudo", () => {
    const modulos: Modulo[] = [
      "dashboard", "crm", "propostas", "analytics", "relatorios",
      "whatsapp", "projetos", "fila", "drive", "admin",
    ];
    for (const m of modulos) expect(canAccess("admin", m)).toBe(true);
  });
});

describe("destinoAposLogin", () => {
  it("perfil inativo vai para a tela de acesso desativado", () => {
    expect(destinoAposLogin({ ativo: false })).toBe("desativado");
  });
  it("perfil ativo entra no portal", () => {
    expect(destinoAposLogin({ ativo: true })).toBe("portal");
  });
  it("sem perfil nunca entra", () => {
    expect(destinoAposLogin(null)).toBe("desativado");
  });
});

describe("canEditarProjeto", () => {
  it("só admin e marketing criam, editam e excluem projeto", () => {
    expect(canEditarProjeto("admin")).toBe(true);
    expect(canEditarProjeto("marketing")).toBe(true);
    expect(canEditarProjeto("arquiteta")).toBe(false);
  });
});
