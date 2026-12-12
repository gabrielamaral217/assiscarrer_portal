import { assertEquals } from "jsr:@std/assert@1";
import { dentroDaRaiz } from "./raiz.ts";

const arvore: Record<string, string[]> = {
  raiz: ["topo"],
  filha: ["raiz"],
  neta: ["filha"],
  irma: ["topo"],
  topo: [],
  a: ["b"],
  b: ["a"],
};
const pais = (id: string) => Promise.resolve(arvore[id] ?? []);

Deno.test("a própria raiz está dentro", async () => {
  assertEquals(await dentroDaRaiz("raiz", "raiz", pais), true);
});
Deno.test("filha direta e neta estão dentro", async () => {
  assertEquals(await dentroDaRaiz("filha", "raiz", pais), true);
  assertEquals(await dentroDaRaiz("neta", "raiz", pais), true);
});
Deno.test("pasta irmã da raiz está fora", async () => {
  assertEquals(await dentroDaRaiz("irma", "raiz", pais), false);
});
Deno.test("ciclo termina em false", async () => {
  assertEquals(await dentroDaRaiz("a", "raiz", pais), false);
});
Deno.test("limite de 20 níveis", async () => {
  const fundo = (id: string) =>
    Promise.resolve(id === "raiz" ? [] : [id === "n0" ? "raiz" : `n${Number(id.slice(1)) - 1}`]);
  assertEquals(await dentroDaRaiz("n10", "raiz", fundo), true);
  assertEquals(await dentroDaRaiz("n40", "raiz", fundo), false);
});
