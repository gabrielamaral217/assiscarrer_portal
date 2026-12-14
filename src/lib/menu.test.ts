import { describe, expect, it } from "vitest";
import { NAV } from "@/lib/constants";
import { montarMenu } from "@/lib/menu";

const resumo = (role: Parameters<typeof montarMenu>[1]) =>
  montarMenu(NAV, role).map((g) => ({ grupo: g.grupo, itens: g.itens.map((i) => i.rotulo) }));

describe("montarMenu", () => {
  it("arquiteta: sem Comercial, com Minha fila", () => {
    expect(resumo("arquiteta")).toEqual([
      { grupo: null, itens: ["Dashboard"] },
      { grupo: "Projetos", itens: ["Minha fila", "Projetos"] },
      { grupo: null, itens: ["Google Drive"] },
    ]);
  });

  it("marketing: Comercial com 5 itens e Fila de demandas", () => {
    const r = resumo("marketing");
    expect(r[1].grupo).toBe("Comercial");
    expect(r[1].itens).toHaveLength(5);
    expect(r[2]).toEqual({ grupo: "Projetos", itens: ["Fila de demandas", "Projetos"] });
  });

  it("admin termina com Administração", () => {
    const r = resumo("admin");
    expect(r[r.length - 1]).toEqual({ grupo: null, itens: ["Administração"] });
  });
});
