import { assertEquals } from "jsr:@std/assert@1";
import { deveRevogar, fonteDrive } from "./conexao.ts";

const conexao = { refresh_token: "r-portal", pasta_raiz_id: "pasta-portal" };
const env = (vars: Record<string, string>) => (k: string) => vars[k];

Deno.test("conexão do portal com pasta: usa refresh e raiz da conexão", () => {
  assertEquals(fonteDrive(conexao, env({})), { refresh: "r-portal", raiz: "pasta-portal" });
});

Deno.test("conexão sem pasta: raiz nula", () => {
  assertEquals(fonteDrive({ refresh_token: "r", pasta_raiz_id: null }, env({})), { refresh: "r", raiz: null });
});

Deno.test("sem conexão: cai nos secrets", () => {
  assertEquals(
    fonteDrive(null, env({ GOOGLE_REFRESH_TOKEN: "r-env", DRIVE_ROOT_FOLDER_ID: "pasta-env" })),
    { refresh: "r-env", raiz: "pasta-env" },
  );
});

Deno.test("sem conexão e sem secrets: null", () => {
  assertEquals(fonteDrive(null, env({})), null);
  assertEquals(fonteDrive(null, env({ GOOGLE_REFRESH_TOKEN: "r-env" })), null);
});

Deno.test("conexão tem prioridade sobre os secrets", () => {
  assertEquals(
    fonteDrive(conexao, env({ GOOGLE_REFRESH_TOKEN: "r-env", DRIVE_ROOT_FOLDER_ID: "pasta-env" })),
    { refresh: "r-portal", raiz: "pasta-portal" },
  );
});

Deno.test("desconectar só revoga no Google sem o refresh dos secrets (Analytics)", () => {
  assertEquals(deveRevogar(env({})), true);
  assertEquals(deveRevogar(env({ GOOGLE_REFRESH_TOKEN: "r-env" })), false);
});
