// Login do Google no navegador (Google Identity Services, token client).
// O access token vive só na memória da aba; no localStorage fica apenas a marca
// de que a pessoa já conectou, para o portal oferecer "Continuar no Drive".

export const ESCOPO_DRIVE = "https://www.googleapis.com/auth/drive.readonly";
const SCRIPT_GIS = "https://accounts.google.com/gsi/client";
const CHAVE = "assiscarrer.drive.conectado";

interface RespostaToken {
  access_token?: string;
  expires_in?: number;
  error?: string;
}

interface ConfigToken {
  client_id: string;
  scope: string;
  prompt: string;
  hint?: string;
  callback: (r: RespostaToken) => void;
  error_callback?: (e: { type: string }) => void;
}

/** O pedaço do `window.google` que o portal usa. */
export interface Gis {
  accounts: {
    oauth2: {
      initTokenClient(config: ConfigToken): { requestAccessToken(): void };
      revoke(token: string, feito?: () => void): void;
    };
  };
}

type Armazem = Pick<Storage, "getItem" | "setItem" | "removeItem">;

declare global {
  interface Window {
    google?: Gis;
  }
}

export function lembrarConectado(sim: boolean, storage: Armazem = localStorage) {
  if (sim) storage.setItem(CHAVE, "1");
  else storage.removeItem(CHAVE);
}

export function jaConectou(storage: Armazem = localStorage): boolean {
  return storage.getItem(CHAVE) === "1";
}

let carregando: Promise<void> | null = null;

/** Carrega o script do Google uma vez. */
export function carregarGis(): Promise<void> {
  if (window.google?.accounts?.oauth2) return Promise.resolve();
  carregando ??= new Promise<void>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = SCRIPT_GIS;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => {
      carregando = null;
      reject(new Error("Não foi possível carregar o login do Google."));
    };
    document.head.appendChild(s);
  });
  return carregando;
}

/**
 * Abre o popup do Google e devolve o token. Precisa ser chamado a partir de um clique
 * (o navegador bloqueia popup fora de gesto do usuário). Com a autorização já dada,
 * o popup fecha sozinho.
 */
export function pedirToken(
  clientId: string,
  opcoes: { dica?: string },
  gis: Gis | undefined = window.google,
  agora: () => number = Date.now,
): Promise<{ token: string; expiraEm: number }> {
  return new Promise((resolve, reject) => {
    if (!gis) return reject(new Error("O login do Google não carregou."));
    const cliente = gis.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: ESCOPO_DRIVE,
      prompt: "",
      ...(opcoes.dica ? { hint: opcoes.dica } : {}),
      callback: (r) => {
        if (r.error || !r.access_token)
          return reject(new Error("O Google não autorizou o acesso ao Drive."));
        resolve({ token: r.access_token, expiraEm: agora() + (r.expires_in ?? 3600) * 1000 });
      },
      error_callback: (e) =>
        reject(
          new Error(
            e?.type === "popup_failed_to_open"
              ? "O navegador bloqueou a janela do Google. Libere janelas pop-up do portal e tente de novo."
              : "A janela do Google foi fechada.",
          ),
        ),
    });
    cliente.requestAccessToken();
  });
}

// Acesso da aba, fora do React: sobrevive à troca de tela e some no logout ou ao fechar a aba.
export interface Acesso {
  token: string;
  expiraEm: number;
}
let acessoAtual: Acesso | null = null;
const ouvintes = new Set<() => void>();

export function lerAcesso(): Acesso | null {
  return acessoAtual;
}
export function salvarAcesso(a: Acesso) {
  acessoAtual = a;
  ouvintes.forEach((f) => f());
}
export function limparAcesso() {
  if (acessoAtual === null) return;
  acessoAtual = null;
  ouvintes.forEach((f) => f());
}
export function ouvirAcesso(f: () => void): () => void {
  ouvintes.add(f);
  return () => ouvintes.delete(f);
}

export function revogarToken(token: string, gis: Gis | undefined = window.google) {
  gis?.accounts.oauth2.revoke(token);
}
