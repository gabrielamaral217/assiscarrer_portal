import { assertEquals } from "jsr:@std/assert@1";
import { processarRetorno, type Dependencias, type Gravacao } from "./retorno.ts";

const VOLTAR = "https://portal.exemplo/admin";
const b64url = (s: string) => btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const ID_TOKEN = `${b64url("{}")}.${b64url('{"email":"escritorio@exemplo.com"}')}.x`;

function deps(over: Partial<Dependencias> = {}) {
  const chamadas = { consumir: 0, gravacoes: [] as Gravacao[] };
  const d: Dependencias = {
    consumirEstado: (_e) => {
      chamadas.consumir++;
      return Promise.resolve({ user_id: "u1", voltar: VOLTAR });
    },
    ehAdminAtivo: () => Promise.resolve(true),
    trocarCode: () => Promise.resolve({ refresh_token: "r", id_token: ID_TOKEN }),
    emailAtual: () => Promise.resolve(null),
    gravar: (g) => {
      chamadas.gravacoes.push(g);
      return Promise.resolve();
    },
    ...over,
  };
  return { d, chamadas };
}

const params = (o: Record<string, string>) => new URLSearchParams(o);

Deno.test("sem state: página de texto 400, nada consumido", async () => {
  const { d, chamadas } = deps();
  const r = await processarRetorno(params({ code: "c" }), d);
  assertEquals(r.tipo, "texto");
  if (r.tipo === "texto") assertEquals(r.status, 400);
  assertEquals(chamadas.consumir, 0);
  assertEquals(chamadas.gravacoes.length, 0);
});

Deno.test("estado inexistente ou vencido: texto 400, não grava", async () => {
  const { d, chamadas } = deps({ consumirEstado: () => Promise.resolve(null) });
  const r = await processarRetorno(params({ state: "s", code: "c" }), d);
  assertEquals(r.tipo, "texto");
  assertEquals(chamadas.gravacoes.length, 0);
});

Deno.test("Google devolveu erro: volta com motivo negado, estado consumido uma vez", async () => {
  const { d, chamadas } = deps();
  const r = await processarRetorno(params({ state: "s", error: "access_denied" }), d);
  assertEquals(r, { tipo: "redirect", url: `${VOLTAR}?drive=erro&motivo=negado` });
  assertEquals(chamadas.consumir, 1);
  assertEquals(chamadas.gravacoes.length, 0);
});

Deno.test("usuário deixou de ser admin: sem_permissao, não troca code", async () => {
  let trocou = false;
  const { d, chamadas } = deps({
    ehAdminAtivo: () => Promise.resolve(false),
    trocarCode: () => {
      trocou = true;
      return Promise.resolve({ refresh_token: "r" });
    },
  });
  const r = await processarRetorno(params({ state: "s", code: "c" }), d);
  assertEquals(r, { tipo: "redirect", url: `${VOLTAR}?drive=erro&motivo=sem_permissao` });
  assertEquals(trocou, false);
  assertEquals(chamadas.gravacoes.length, 0);
});

Deno.test("sem refresh_token: sem_refresh e não grava", async () => {
  const { d, chamadas } = deps({ trocarCode: () => Promise.resolve({ id_token: ID_TOKEN }) });
  const r = await processarRetorno(params({ state: "s", code: "c" }), d);
  assertEquals(r, { tipo: "redirect", url: `${VOLTAR}?drive=erro&motivo=sem_refresh` });
  assertEquals(chamadas.gravacoes.length, 0);
});

Deno.test("falha na troca do code: erro genérico, não grava", async () => {
  const { d, chamadas } = deps({ trocarCode: () => Promise.reject(new Error("x")) });
  const r = await processarRetorno(params({ state: "s", code: "c" }), d);
  assertEquals(r, { tipo: "redirect", url: `${VOLTAR}?drive=erro&motivo=falha` });
  assertEquals(chamadas.gravacoes.length, 0);
});

Deno.test("sucesso: grava e volta conectado; mesma conta mantém a pasta", async () => {
  const { d, chamadas } = deps({ emailAtual: () => Promise.resolve("escritorio@exemplo.com") });
  const r = await processarRetorno(params({ state: "s", code: "c" }), d);
  assertEquals(r, { tipo: "redirect", url: `${VOLTAR}?drive=conectado` });
  assertEquals(chamadas.gravacoes, [
    { refresh_token: "r", email: "escritorio@exemplo.com", conectado_por: "u1", manterPasta: true },
  ]);
});

Deno.test("sucesso com outra conta: zera a pasta", async () => {
  const { d, chamadas } = deps({ emailAtual: () => Promise.resolve("antiga@exemplo.com") });
  await processarRetorno(params({ state: "s", code: "c" }), d);
  assertEquals(chamadas.gravacoes[0].manterPasta, false);
});
