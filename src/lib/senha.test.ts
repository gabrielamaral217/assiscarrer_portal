import { describe, expect, it } from "vitest";
import { validarSenha } from "./senha";

describe("validarSenha", () => {
  it("recusa senha curta", () => {
    expect(validarSenha("12345")).toMatch(/ao menos 6/);
    expect(validarSenha("")).not.toBeNull();
  });
  it("aceita 6 ou mais", () => {
    expect(validarSenha("123456")).toBeNull();
  });
});
