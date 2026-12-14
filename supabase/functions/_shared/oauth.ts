// Regras puras do OAuth do Google (fluxo "web server") usadas pela conexão do Drive.

export const ESCOPOS_DRIVE = "https://www.googleapis.com/auth/drive.readonly openid email";

/** URL da tela de autorização do Google. */
export function urlAutorizacao(p: { clientId: string; redirectUri: string; estado: string }): string {
  const q = new URLSearchParams({
    client_id: p.clientId,
    redirect_uri: p.redirectUri,
    response_type: "code",
    scope: ESCOPOS_DRIVE,
    access_type: "offline",
    prompt: "consent",
    include_granted_scopes: "true",
    state: p.estado,
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${q}`;
}

/** `voltar` precisa ser http(s) e ter a origem exatamente numa das origens do portal. */
export function voltarPermitido(voltar: string, origens: string[]): boolean {
  let url: URL;
  try {
    url = new URL(voltar);
  } catch {
    return false;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return false;
  const lista = origens.map((o) => o.trim().replace(/\/+$/, "")).filter(Boolean);
  return lista.includes(url.origin);
}

/** E-mail do payload de um id_token (recebido direto do endpoint de token, por TLS). */
export function emailDoIdToken(idToken: string): string | null {
  const partes = idToken.split(".");
  if (partes.length !== 3) return null;
  try {
    const b64 = partes[1].replace(/-/g, "+").replace(/_/g, "/");
    const bin = atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4));
    const texto = new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
    const email = (JSON.parse(texto) as { email?: unknown }).email;
    return typeof email === "string" && email ? email : null;
  } catch {
    return null;
  }
}

/** 32 bytes aleatórios em base64url (43 caracteres). */
export function novoEstado(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** Endereço de volta ao portal com o resultado em `drive=` (e `motivo=` no erro). */
export function destinoRetorno(voltar: string, resultado: "conectado" | "erro", motivo?: string): string {
  const url = new URL(voltar);
  url.searchParams.set("drive", resultado);
  if (motivo) url.searchParams.set("motivo", motivo);
  return url.toString();
}
