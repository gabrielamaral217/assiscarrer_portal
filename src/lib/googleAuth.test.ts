import { describe, expect, it } from "vitest";
import { ESCOPO_DRIVE, jaConectou, lembrarConectado, pedirToken, type Gis } from "./googleAuth";

function storageFalso() {
  const dados = new Map<string, string>();
  return {
    dados,
    getItem: (k: string) => dados.get(k) ?? null,
    setItem: (k: string, v: string) => void dados.set(k, v),
    removeItem: (k: string) => void dados.delete(k),
  };
}

describe("lembrarConectado / jaConectou", () => {
  it("guarda só a marca, nunca token", () => {
    const s = storageFalso();
    expect(jaConectou(s)).toBe(false);
    lembrarConectado(true, s);
    expect(jaConectou(s)).toBe(true);
    expect([...s.dados.entries()]).toEqual([["assiscarrer.drive.conectado", "1"]]);
    lembrarConectado(false, s);
    expect(jaConectou(s)).toBe(false);
    expect(s.dados.size).toBe(0);
  });
});

function gisFalso(resposta: "ok" | "fechou" | "erro") {
  const configs: Record<string, unknown>[] = [];
  const gis: Gis = {
    accounts: {
      oauth2: {
        initTokenClient: (config) => {
          configs.push(config as unknown as Record<string, unknown>);
          return {
            requestAccessToken: () => {
              if (resposta === "ok") config.callback({ access_token: "tok", expires_in: 3599 });
              else if (resposta === "erro") config.callback({ error: "access_denied" });
              else config.error_callback?.({ type: "popup_closed" });
            },
          };
        },
        revoke: () => undefined,
      },
    },
  };
  return { gis, configs };
}

describe("pedirToken", () => {
  it("resolve com o token e a expiração calculada", async () => {
    const { gis, configs } = gisFalso("ok");
    const r = await pedirToken("cid", { dica: "ana@x.com" }, gis, () => 1_000);
    expect(r).toEqual({ token: "tok", expiraEm: 1_000 + 3599 * 1000 });
    expect(configs[0]).toMatchObject({ client_id: "cid", scope: ESCOPO_DRIVE, prompt: "", hint: "ana@x.com" });
    expect(ESCOPO_DRIVE).toBe("https://www.googleapis.com/auth/drive.readonly");
  });

  it("rejeita quando a pessoa fecha o popup", async () => {
    const { gis } = gisFalso("fechou");
    await expect(pedirToken("cid", {}, gis)).rejects.toThrow("A janela do Google foi fechada.");
  });

  it("rejeita quando o Google recusa", async () => {
    const { gis } = gisFalso("erro");
    await expect(pedirToken("cid", {}, gis)).rejects.toThrow("O Google não autorizou o acesso ao Drive.");
  });
});
