// Acesso Google por REST: troca o refresh token por access token.
// Nunca loga nem devolve tokens ou o corpo que contenha credenciais.
import { ErroHttp } from "./erros.ts";

type Env = (nome: string) => string | undefined;
const envReal: Env = (nome) => Deno.env.get(nome);

/**
 * Troca um refresh token por access token com o app OAuth dos secrets.
 * `mensagemRevogado` é o texto quando o Google responde `invalid_grant` (token revogado
 * ou vencido): cada integração diz ao usuário o próprio caminho para reconectar.
 */
export async function trocarRefresh(
  refresh: string,
  mensagemRevogado = "Falha ao autenticar no Google.",
  env: Env = envReal,
): Promise<string> {
  const id = env("GOOGLE_CLIENT_ID");
  const secret = env("GOOGLE_CLIENT_SECRET");
  if (!id || !secret) throw new ErroHttp(412, "App do Google não configurado.");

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
    const corpo = await res.text().catch(() => "");
    // O corpo de erro do Google não traz o token; só o código do erro.
    console.error("[google] token", res.status, corpo);
    if (corpo.includes("invalid_grant")) throw new ErroHttp(502, mensagemRevogado);
    throw new ErroHttp(502, "Falha ao autenticar no Google.");
  }
  const corpo = (await res.json()) as { access_token?: string };
  if (!corpo.access_token) throw new ErroHttp(502, "Falha ao autenticar no Google.");
  return corpo.access_token;
}

/** Access token dos secrets (usado pelo Analytics). Sem secrets, null. */
export async function accessToken(env: Env = envReal): Promise<string | null> {
  const id = env("GOOGLE_CLIENT_ID");
  const secret = env("GOOGLE_CLIENT_SECRET");
  const refresh = env("GOOGLE_REFRESH_TOKEN");
  if (!id || !secret || !refresh) return null;
  return await trocarRefresh(refresh, undefined, env);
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
