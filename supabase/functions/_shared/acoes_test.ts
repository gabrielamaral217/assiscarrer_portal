import { assertEquals, assertStrictEquals } from "jsr:@std/assert@1";
import { buscarAcao } from "./acoes.ts";

const real = () => Promise.resolve(1);

Deno.test("buscarAcao: nomes herdados do Object não são ações", () => {
  for (const n of ["constructor", "__proto__", "hasOwnProperty", "toString", "valueOf"])
    assertEquals(buscarAcao({ real }, n), undefined, n);
});
Deno.test("buscarAcao: ação real é encontrada", () => {
  assertStrictEquals(buscarAcao({ real }, "real"), real);
  assertEquals(buscarAcao({ real }, "outra"), undefined);
});
