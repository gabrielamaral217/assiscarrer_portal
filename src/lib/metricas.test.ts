import { describe, expect, it } from "vitest";
import { resumoDashboard, resumoMinhasDemandas } from "./metricas";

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
      id, nome: id, etapa: status, data_entrega,
    });
    const r = resumoDashboard([], [p("a", "entregue", null), p("b", "render", null)], hoje);
    expect(r.projetosAtivos).toBe(1);
  });

  it("projeto pausado não conta como ativo nem como próxima entrega", () => {
    const p = (id: string, etapa: any, data_entrega: string | null) => ({ id, nome: id, etapa, data_entrega });
    const r = resumoDashboard([], [p("a", "pausado", "2026-12-20"), p("b", "render", "2026-12-21")], hoje);
    expect(r.projetosAtivos).toBe(1);
    expect(r.proximasEntregas.map((x) => x.id)).toEqual(["b"]);
  });

  it("próximas entregas: só datas de hoje em diante, ordenadas, máximo 5, sem entregues", () => {
    const p = (id: string, status: any, data_entrega: string | null) => ({
      id, nome: id, etapa: status, data_entrega,
    });
    const projetos = [
      p("passado", "render", "2026-12-01"),
      p("sem-data", "render", null),
      p("entregue", "entregue", "2026-12-20"),
      p("d", "render", "2026-12-30"),
      p("hoje", "medicao_briefing", "2026-12-12"),
      p("b", "render", "2026-12-14"),
      p("c", "revisao_interna", "2026-12-15"),
      p("e", "pausado", "2027-01-10"),
      p("f", "render", "2027-02-01"),
    ];
    const r = resumoDashboard([], projetos, hoje);
    expect(r.proximasEntregas.map((x) => x.id)).toEqual(["hoje", "b", "c", "d", "f"]);
  });
});

describe("resumoMinhasDemandas", () => {
  const d = (id: string, assignee_id: string, status: any, data_revisao: string | null = null) => ({
    id, assignee_id, status, prioridade: "normal" as const, data_revisao, data_cliente: null,
    created_at: "2026-12-01T00:00:00Z", concluida_em: null,
  });
  it("conta só as da pessoa, só não concluídas, e atrasadas por data", () => {
    const r = resumoMinhasDemandas(
      [
        d("1", "u1", "a_fazer", "2026-12-01"),
        d("2", "u1", "fazendo", "2026-12-30"),
        d("3", "u1", "concluida", "2026-12-01"),
        d("4", "u2", "a_fazer", "2026-12-01"),
      ],
      "u1",
      hoje,
    );
    expect(r).toEqual({ abertas: 2, atrasadas: 1 });
  });
});
