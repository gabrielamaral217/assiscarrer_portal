import { assertEquals } from "jsr:@std/assert@1";
import { agregarLeads } from "./relatorio.ts";

Deno.test("agregarLeads: lista vazia zera tudo", () => {
  assertEquals(agregarLeads([]), {
    totalLeads: 0,
    porStatus: {},
    porOrigem: {},
    pipeline: 0,
    ganhos: 0,
    valorGanho: 0,
  });
});

Deno.test("agregarLeads: ganho entra em valorGanho, aberto em pipeline", () => {
  const r = agregarLeads([
    { status: "ganho", origem: "Instagram", valor_estimado: 1000 },
    { status: "novo", origem: null, valor_estimado: 500 },
    { status: "perdido", origem: "Instagram", valor_estimado: 9999 },
  ]);
  assertEquals(r.totalLeads, 3);
  assertEquals(r.pipeline, 500);
  assertEquals(r.ganhos, 1);
  assertEquals(r.valorGanho, 1000);
  assertEquals(r.porOrigem["Sem origem"], 1);
  assertEquals(r.porOrigem["Instagram"], 2);
  assertEquals(r.porStatus, { ganho: 1, novo: 1, perdido: 1 });
});
