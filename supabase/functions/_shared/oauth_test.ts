import { assert, assertEquals, assertNotEquals } from "jsr:@std/assert@1";
import {
  destinoRetorno,
  emailDoIdToken,
  ESCOPOS_DRIVE,
  novoEstado,
  urlAutorizacao,
  voltarPermitido,
} from "./oauth.ts";

Deno.test("urlAutorizacao traz os parâmetros fixos, o estado e o retorno", () => {
  const url = new URL(
    urlAutorizacao({ clientId: "cid", redirectUri: "https://x.supabase.co/functions/v1/drive-retorno", estado: "abc" }),
  );
  assertEquals(url.origin + url.pathname, "https://accounts.google.com/o/oauth2/v2/auth");
  const p = url.searchParams;
  assertEquals(p.get("client_id"), "cid");
  assertEquals(p.get("redirect_uri"), "https://x.supabase.co/functions/v1/drive-retorno");
  assertEquals(p.get("state"), "abc");
  assertEquals(p.get("response_type"), "code");
  assertEquals(p.get("access_type"), "offline");
  assertEquals(p.get("prompt"), "consent");
  assertEquals(p.get("include_granted_scopes"), "true");
  assertEquals(p.get("scope"), ESCOPOS_DRIVE);
  assertEquals(ESCOPOS_DRIVE, "https://www.googleapis.com/auth/drive.readonly openid email");
});

Deno.test("voltarPermitido só aceita origem da lista", () => {
  const origens = ["https://gabrielamaral217.github.io", "http://localhost:3123"];
  assert(voltarPermitido("https://gabrielamaral217.github.io/assiscarrer_portal/admin", origens));
  assert(voltarPermitido("http://localhost:3123/admin", origens));
  assert(!voltarPermitido("https://evil.example/x", origens));
  assert(!voltarPermitido("https://gabrielamaral217.github.io.evil.example/x", origens));
  assert(!voltarPermitido("javascript:alert(1)", origens));
  assert(!voltarPermitido("http://gabrielamaral217.github.io/admin", origens));
  assert(!voltarPermitido("nada", origens));
  assert(!voltarPermitido("https://gabrielamaral217.github.io/admin", []));
});

// base64url de texto UTF-8, como o Google codifica o payload do id_token.
const b64url = (s: string) =>
  btoa(String.fromCharCode(...new TextEncoder().encode(s)))
    .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const jwt = (payload: string) => `${b64url('{"alg":"RS256"}')}.${b64url(payload)}.assinatura`;

Deno.test("emailDoIdToken lê o e-mail do payload", () => {
  assertEquals(emailDoIdToken(jwt('{"email":"ana@exemplo.com","sub":"1"}')), "ana@exemplo.com");
  // nome com acento e bytes que viram - e _ no base64url
  assertEquals(emailDoIdToken(jwt('{"name":"Conceição ???>>>","email":"c@x.com"}')), "c@x.com");
  assertEquals(emailDoIdToken(jwt('{"sub":"1"}')), null);
  assertEquals(emailDoIdToken("lixo"), null);
  assertEquals(emailDoIdToken(""), null);
});

Deno.test("novoEstado tem 43 caracteres base64url e não repete", () => {
  const a = novoEstado();
  const b = novoEstado();
  assertEquals(a.length, 43);
  assert(/^[A-Za-z0-9_-]+$/.test(a));
  assertNotEquals(a, b);
});

Deno.test("destinoRetorno acrescenta drive e motivo preservando a query", () => {
  assertEquals(
    destinoRetorno("https://x.io/a?b=1", "erro", "sem_refresh"),
    "https://x.io/a?b=1&drive=erro&motivo=sem_refresh",
  );
  assertEquals(destinoRetorno("https://x.io/a", "conectado"), "https://x.io/a?drive=conectado");
});
