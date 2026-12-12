import { describe, expect, it } from "vitest";
import { resumoDashboard } from "./metricas";

const hoje = new Date("2026-12-12T10:00:00");

describe("resumoDashboard", () => {
  const leads = [
    { status: "novo", valor_estimado: 1000 },
    { status: "ganho", valor_estimado: 5000 },
    { status: "perdido", valor_estimado: 300 },
    { status: "proposta", valor_estimado: null },
  ] as const;

  it("conta leads abertos e soma o pipeline só dos abertos", () => {
    const r = resumoDashboard([...leads], [], hoje);
    expect(r.totalLeads).toBe(4);
    expect(r.leadsAbertos).toBe(2);
    expect(r.pipeline).toBe(1000);
  });

  it("funil tem as 6 chaves, mesmo zeradas", () => {
    const r = resumoDashboard([], [], hoje);
    expect(Object.keys(r.funil).sort()).toEqual(
      ["contatado", "ganho", "novo", "perdido", "proposta", "qualificado"],
    );
    expect(Object.values(r.funil).every((n) => n === 0)).toBe(true);
    const r2 = resumoDashboard([...leads], [], hoje);
    expect(r2.funil.novo).toBe(1);
  });

  it("projetos entregues não contam como ativos", () => {
    const p = (id: string, status: any, data_entrega: string | null) => ({
      id, nome: id, status, data_entrega,
    });
    const r = resumoDashboard([], [p("a", "entregue", null), p("b", "em_andamento", null)], hoje);
    expect(r.projetosAtivos).toBe(1);
  });

  it("próximas entregas: só datas de hoje em diante, ordenadas, máximo 5, sem entregues", () => {
    const p = (id: string, status: any, data_entrega: string | null) => ({
      id, nome: id, status, data_entrega,
    });
    const projetos = [
      p("passado", "em_andamento", "2026-12-01"),
      p("sem-data", "em_andamento", null),
      p("entregue", "entregue", "2026-12-20"),
      p("d", "em_andamento", "2026-12-30"),
      p("hoje", "briefing", "2026-12-12"),
      p("b", "em_andamento", "2026-12-14"),
      p("c", "revisao", "2026-12-15"),
      p("e", "pausado", "2027-01-10"),
      p("f", "em_andamento", "2027-02-01"),
    ];
    const r = resumoDashboard([], projetos, hoje);
    expect(r.proximasEntregas.map((x) => x.id)).toEqual(["hoje", "b", "c", "d", "e"]);
  });
});
