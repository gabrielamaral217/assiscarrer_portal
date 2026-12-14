import { describe, expect, it } from "vitest";
import {
  ETAPAS,
  ETAPA_INFO,
  atrasada,
  clientesDosProjetos,
  filtrarProjetos,
  observacaoDevolvida,
  opcoesResponsavel,
  ordenarFila,
  podeAjustar,
  proximasAcoes,
  type DemandaFila,
} from "./projetos";
import type { Profile } from "@/lib/types/database";

const hoje = new Date(2026, 11, 14);

function dem(id: string, o: Partial<DemandaFila> = {}): DemandaFila {
  return {
    id,
    status: "a_fazer",
    prioridade: "normal",
    data_revisao: null,
    data_cliente: null,
    created_at: "2026-12-01T10:00:00Z",
    concluida_em: null,
    assignee_id: "u1",
    ...o,
  };
}
const ids = (l: DemandaFila[]) => l.map((d) => d.id);

describe("ordenarFila", () => {
  it("prioridade vem antes da data", () => {
    const r = ordenarFila(
      [dem("n", { data_revisao: "2026-12-15" }), dem("u", { prioridade: "urgente" })],
      hoje,
    );
    expect(ids(r.abertas)).toEqual(["u", "n"]);
  });
  it("dentro da prioridade, a data mais cedo entre revisão e cliente; sem data no fim", () => {
    const a = dem("a", { data_revisao: "2026-12-20", data_cliente: "2026-12-16" });
    const b = dem("b", { data_revisao: "2026-12-18" });
    const c = dem("c");
    expect(ids(ordenarFila([c, b, a], hoje).abertas)).toEqual(["a", "b", "c"]);
  });
  it("empate de data desempata por created_at", () => {
    const x = dem("x", { data_cliente: "2026-12-16", created_at: "2026-12-05T10:00:00Z" });
    const y = dem("y", { data_revisao: "2026-12-16", created_at: "2026-12-02T10:00:00Z" });
    const z = dem("z", { created_at: "2026-12-03T10:00:00Z" });
    const w = dem("w", { created_at: "2026-12-01T10:00:00Z" });
    expect(ids(ordenarFila([x, z, y, w], hoje).abertas)).toEqual(["y", "x", "w", "z"]);
  });
  it("fazendo e a_fazer ficam na mesma lista", () => {
    const r = ordenarFila(
      [dem("a", { status: "a_fazer", data_cliente: "2026-12-20" }), dem("f", { status: "fazendo", data_cliente: "2026-12-18" })],
      hoje,
    );
    expect(ids(r.abertas)).toEqual(["f", "a"]);
  });
  it("separa em_revisao e esconde concluídas com mais de 30 dias", () => {
    const r = ordenarFila(
      [
        dem("rev2", { status: "em_revisao", prioridade: "alta" }),
        dem("rev1", { status: "em_revisao", prioridade: "urgente" }),
        dem("velha", { status: "concluida", concluida_em: "2026-11-10T12:00:00Z" }),
        dem("c1", { status: "concluida", concluida_em: "2026-12-01T12:00:00Z" }),
        dem("c2", { status: "concluida", concluida_em: "2026-12-10T12:00:00Z" }),
        dem("sem", { status: "concluida", concluida_em: null }),
      ],
      hoje,
    );
    expect(ids(r.emRevisao)).toEqual(["rev1", "rev2"]);
    expect(ids(r.concluidas)).toEqual(["c2", "c1"]);
    expect(r.abertas).toEqual([]);
  });
});

describe("atrasada", () => {
  it("qualquer data antes de hoje e não concluída", () => {
    expect(atrasada(dem("a", { data_revisao: "2026-12-13" }), hoje)).toBe(true);
    expect(atrasada(dem("b", { data_cliente: "2026-12-01", status: "em_revisao" }), hoje)).toBe(true);
    expect(atrasada(dem("c", { data_revisao: "2026-12-20", data_cliente: "2026-12-10" }), hoje)).toBe(true);
    expect(atrasada(dem("d"), hoje)).toBe(false);
  });
  it("concluída nunca está atrasada; hoje não é atraso", () => {
    expect(atrasada(dem("a", { status: "concluida", data_revisao: "2026-12-01" }), hoje)).toBe(false);
    expect(atrasada(dem("b", { data_revisao: "2026-12-14" }), hoje)).toBe(false);
  });
});

describe("podeAjustar", () => {
  it("só com_cliente, executivo, revisao_executivo e entregue", () => {
    expect(ETAPAS.filter(podeAjustar)).toEqual(["com_cliente", "executivo", "revisao_executivo", "entregue"]);
  });
  it("etapas e rótulos", () => {
    expect(ETAPAS).toHaveLength(10);
    expect(ETAPA_INFO.revisao_executivo.label).toBe("Revisão do executivo");
  });
});

describe("proximasAcoes", () => {
  it("responsável", () => {
    expect(proximasAcoes("a_fazer", "responsavel").map((a) => a.para)).toEqual(["fazendo"]);
    expect(proximasAcoes("fazendo", "responsavel").map((a) => a.para)).toEqual(["em_revisao", "a_fazer"]);
    expect(proximasAcoes("em_revisao", "responsavel").map((a) => a.para)).toEqual(["fazendo"]);
    expect(proximasAcoes("concluida", "responsavel")).toEqual([]);
    expect(proximasAcoes("a_fazer", "responsavel")[0].rotulo).toBe("Começar");
  });
  it("gestor tem as mesmas de a_fazer e fazendo", () => {
    expect(proximasAcoes("a_fazer", "gestor")).toEqual(proximasAcoes("a_fazer", "responsavel"));
    expect(proximasAcoes("fazendo", "gestor")).toEqual(proximasAcoes("fazendo", "responsavel"));
  });
  it("gestor revisa: OK conclui, Devolver volta para fazendo pedindo motivo", () => {
    expect(proximasAcoes("em_revisao", "gestor")).toEqual([
      { rotulo: "OK", para: "concluida" },
      { rotulo: "Devolver", para: "fazendo", pedeMotivo: true },
    ]);
  });
  it("leitor não tem ações", () => {
    expect(proximasAcoes("fazendo", "leitor")).toEqual([]);
  });
});

describe("opcoesResponsavel", () => {
  const p = (id: string, nome: string, ativo: boolean) => ({ id, nome, ativo }) as Profile;
  it("inclui responsável desativado que ainda tem demanda, sem repetir, por nome", () => {
    const ana = p("1", "Ana", true);
    const caio = p("3", "Caio", true);
    const bia = p("2", "Bia", false);
    const inativaSemDemanda = p("4", "Dora", false);
    const r = opcoesResponsavel([caio, ana, inativaSemDemanda], [
      { assignee: bia },
      { assignee: ana },
      { assignee: bia },
      { assignee: null },
    ]);
    expect(r.map((x) => x.nome)).toEqual(["Ana", "Bia", "Caio"]);
  });
});

describe("observacaoDevolvida", () => {
  it("sem nota anterior, só o motivo", () => {
    expect(observacaoDevolvida("faltou a planta", null)).toBe("Devolvida: faltou a planta");
    expect(observacaoDevolvida("faltou a planta", "  ")).toBe("Devolvida: faltou a planta");
  });
  it("com nota anterior, mantém a nota abaixo", () => {
    expect(observacaoDevolvida("faltou a planta", "cliente quer piso claro")).toBe(
      "Devolvida: faltou a planta\ncliente quer piso claro",
    );
  });
  it("apara espaços do motivo e da nota", () => {
    expect(observacaoDevolvida("  ajustar  ", "  nota  ")).toBe("Devolvida: ajustar\nnota");
  });
});

describe("filtrarProjetos", () => {
  type P = Parameters<typeof filtrarProjetos>[0][number];
  const p = (o: Partial<P>): P => ({
    nome: "X", cliente: null, etapa: "medicao_briefing", responsavel_id: null,
    data_entrega: null, created_at: "2026-12-01T00:00:00Z", ...o,
  });
  const lista = [
    p({ nome: "Bosque do Imperador", cliente: "Carol e Guilherme", etapa: "executivo", responsavel_id: "u1", data_entrega: "2027-02-01", created_at: "2026-12-03T00:00:00Z" }),
    p({ nome: "Andromeda", cliente: "Sapore Açaí", created_at: "2026-12-02T00:00:00Z" }),
    p({ nome: "Colinas", cliente: "Sapore Gelato", responsavel_id: "u2", data_entrega: "2027-01-10", created_at: "2026-12-01T00:00:00Z" }),
  ];
  const base = { busca: "", etapa: "todas", cliente: "todos", responsavel: "todos", ordem: "recentes" } as const;
  const nomes = (r: P[]) => r.map((x) => x.nome);

  it("busca no nome e no cliente, sem acento nem caixa", () => {
    expect(nomes(filtrarProjetos(lista, { ...base, busca: "acai" }))).toEqual(["Andromeda"]);
    expect(nomes(filtrarProjetos(lista, { ...base, busca: "  IMPERADOR " }))).toEqual(["Bosque do Imperador"]);
  });
  it("filtra por etapa, cliente e responsável (inclusive sem responsável)", () => {
    expect(nomes(filtrarProjetos(lista, { ...base, etapa: "executivo" }))).toEqual(["Bosque do Imperador"]);
    expect(nomes(filtrarProjetos(lista, { ...base, cliente: "Sapore Gelato" }))).toEqual(["Colinas"]);
    expect(nomes(filtrarProjetos(lista, { ...base, responsavel: "sem" }))).toEqual(["Andromeda"]);
    expect(nomes(filtrarProjetos(lista, { ...base, responsavel: "u2" }))).toEqual(["Colinas"]);
  });
  it("ordena por recentes, nome e entrega (sem data no fim)", () => {
    expect(nomes(filtrarProjetos(lista, base))).toEqual(["Bosque do Imperador", "Andromeda", "Colinas"]);
    expect(nomes(filtrarProjetos(lista, { ...base, ordem: "nome" }))).toEqual(["Andromeda", "Bosque do Imperador", "Colinas"]);
    expect(nomes(filtrarProjetos(lista, { ...base, ordem: "entrega" }))).toEqual(["Colinas", "Bosque do Imperador", "Andromeda"]);
  });
  it("lista os clientes distintos em ordem", () => {
    expect(clientesDosProjetos([...lista, p({ cliente: "Sapore Açaí" })])).toEqual(["Carol e Guilherme", "Sapore Açaí", "Sapore Gelato"]);
  });
});
