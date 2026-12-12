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

import { caminhoAteRaiz } from "./raiz.ts";

Deno.test("caminhoAteRaiz: multi-parent usa só a cadeia que chega à raiz", async () => {
  const t: Record<string, string[]> = {
    pasta: ["fora", "dentro"],
    fora: ["topo"],
    dentro: ["raiz"],
    topo: [],
  };
  const p = (id: string) => Promise.resolve(t[id] ?? []);
  assertEquals(await caminhoAteRaiz("pasta", "raiz", p), ["raiz", "dentro", "pasta"]);
});
Deno.test("caminhoAteRaiz: fora da raiz é null; a raiz é ela mesma", async () => {
  assertEquals(await caminhoAteRaiz("irma", "raiz", pais), null);
  assertEquals(await caminhoAteRaiz("raiz", "raiz", pais), ["raiz"]);
  assertEquals(await caminhoAteRaiz("neta", "raiz", pais), ["raiz", "filha", "neta"]);
});
