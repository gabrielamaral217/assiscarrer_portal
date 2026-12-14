import { describe, expect, it } from "vitest";
import { mensagemRetorno } from "./drive";

describe("mensagemRetorno", () => {
  it("sem parâmetro: nada", () => {
    expect(mensagemRetorno(null, null)).toBeNull();
  });
  it("conectado", () => {
    expect(mensagemRetorno("conectado", null)).toEqual({
      tipo: "sucesso",
      texto: "Google Drive conectado. Agora escolha a pasta raiz.",
    });
  });
  it("negado", () => {
    expect(mensagemRetorno("erro", "negado")).toEqual({
      tipo: "erro",
      texto: "A autorização foi cancelada no Google.",
    });
  });
  it("sem permissão", () => {
    expect(mensagemRetorno("erro", "sem_permissao")?.texto).toBe(
      "Só um administrador pode conectar o Drive.",
    );
  });
  it("sem refresh", () => {
    expect(mensagemRetorno("erro", "sem_refresh")?.texto).toBe(
      "O Google não liberou o acesso contínuo. Remova o acesso do portal em myaccount.google.com/permissions e conecte de novo.",
    );
  });
  it("outro erro", () => {
    expect(mensagemRetorno("erro", "falha")).toEqual({
      tipo: "erro",
      texto: "Não foi possível conectar o Google Drive.",
    });
    expect(mensagemRetorno("erro", null)?.tipo).toBe("erro");
  });
  it("valor desconhecido: nada", () => {
    expect(mensagemRetorno("qualquer", null)).toBeNull();
  });
});
