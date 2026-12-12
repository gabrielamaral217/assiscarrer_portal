import { describe, expect, it } from "vitest";
import { numeroBR, valorParaCampo } from "./numero";

describe("numeroBR", () => {
  it.each([
    ["1.234,56", 1234.56],
    ["1234,56", 1234.56],
    ["1234.56", 1234.56],
    ["1.500", 1500],
    ["50000", 50000],
    ["1.234.567", 1234567],
    ["R$ 2.500,00", 2500],
  ])("%s -> %s", (entrada, esperado) => {
    expect(numeroBR(entrada)).toBe(esperado);
  });
  it("vazio ou inválido -> null", () => {
    expect(numeroBR("")).toBeNull();
    expect(numeroBR("abc")).toBeNull();
  });
  it("ida e volta do campo de edição não muda o valor", () => {
    for (const v of [1500.5, 1234.56, 1500, 50000, 0.5, 1000000.25]) {
      expect(numeroBR(valorParaCampo(v))).toBe(v);
    }
    expect(valorParaCampo(null)).toBe("");
  });
});
