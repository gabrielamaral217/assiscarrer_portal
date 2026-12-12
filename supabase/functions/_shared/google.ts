// Acesso Google por REST: troca o refresh token por access token.
// Nunca loga nem devolve tokens ou o corpo que contenha credenciais.
import { ErroHttp } from "./contexto.ts";

export async function accessToken(): Promise<string | null> {
  const id = Deno.env.get("GOOGLE_CLIENT_ID");
  const secret = Deno.env.get("GOOGLE_CLIENT_SECRET");
  const refresh = Deno.env.get("GOOGLE_REFRESH_TOKEN");
  if (!id || !secret || !refresh) return null;

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: id,
      client_secret: secret,
      refresh_token: refresh,
      grant_type: "refresh_token",
    }),
  });
  if (!res.ok) {
    console.error("[google] token", res.status, await res.text().catch(() => ""));
    throw new ErroHttp(502, "Falha ao autenticar no Google.");
  }
  const corpo = (await res.json()) as { access_token?: string };
  if (!corpo.access_token) throw new ErroHttp(502, "Falha ao autenticar no Google.");
  return corpo.access_token;
}

/** Chama uma API Google; em erro, loga o corpo cru e lança ErroHttp 502 com `mensagem`. */
export async function chamarGoogle<T>(
  url: string,
  init: RequestInit,
  mensagem: string,
): Promise<T> {
  const res = await fetch(url, init);
  if (!res.ok) {
    console.error("[google]", url.split("?")[0], res.status, await res.text().catch(() => ""));
    throw new ErroHttp(502, mensagem);
  }
  return (await res.json()) as T;
}
