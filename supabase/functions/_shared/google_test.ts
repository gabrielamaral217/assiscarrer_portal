import { assertEquals, assertRejects } from "jsr:@std/assert@1";
import { ErroHttp } from "./erros.ts";
import { accessToken, trocarRefresh } from "./google.ts";

const vars: Record<string, string> = {
  GOOGLE_CLIENT_ID: "cid",
  GOOGLE_CLIENT_SECRET: "csecret",
  GOOGLE_REFRESH_TOKEN: "r-env",
};
const env = (k: string) => vars[k];

function googleRecusa() {
  const original = globalThis.fetch;
  globalThis.fetch = () =>
    Promise.resolve(new Response('{"error":"invalid_grant"}', { status: 400 }));
  return () => (globalThis.fetch = original);
}

Deno.test("Analytics com refresh revogado mantém a mensagem genérica", async () => {
  const restaura = googleRecusa();
  try {
    const e = await assertRejects(() => accessToken(env), ErroHttp);
    assertEquals(e.message, "Falha ao autenticar no Google.");
  } finally {
    restaura();
  }
});

Deno.test("Drive passa a própria mensagem para refresh revogado", async () => {
  const restaura = googleRecusa();
  try {
    const e = await assertRejects(
      () => trocarRefresh("r", "Reconecte o Google Drive em Administração.", env),
      ErroHttp,
    );
    assertEquals(e.message, "Reconecte o Google Drive em Administração.");
  } finally {
    restaura();
  }
});
