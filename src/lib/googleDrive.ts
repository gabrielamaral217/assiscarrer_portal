// Drive API v3 chamada direto do navegador, com o token da própria pessoa.
// O token nunca sai desta aba: nada de servidor, storage ou URL.

const API = "https://www.googleapis.com/drive/v3";
export const MIME_PASTA = "application/vnd.google-apps.folder";
const ID_VALIDO = /^[A-Za-z0-9_-]{5,128}$/;

export interface ItemDrive {
  id: string;
  nome: string;
  mimeType: string;
  link: string;
  modificado: string;
  pasta: boolean;
}

export class ErroDrive extends Error {
  constructor(
    readonly status: number,
    mensagem: string,
  ) {
    super(mensagem);
    this.name = "ErroDrive";
  }
}

/** Id da pasta num link do Drive (`/folders/<id>` ou `open?id=<id>`); null se não for pasta. */
export function idDaPasta(url: string | null | undefined): string | null {
  if (!url) return null;
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return null;
  }
  if (u.protocol !== "https:" || u.hostname !== "drive.google.com") return null;
  const m = u.pathname.match(/^\/drive\/(?:u\/\d+\/)?folders\/([^/]+)\/?$/);
  const id = m ? m[1] : u.pathname === "/open" ? u.searchParams.get("id") : null;
  return id && ID_VALIDO.test(id) ? id : null;
}

/** Token ainda serve? Folga de 60 s para não falhar no meio de uma listagem. */
export function tokenValido(t: { expiraEm: number } | null, agora = Date.now()): boolean {
  return Boolean(t && t.expiraEm - agora > 60_000);
}

async function get<T>(token: string, url: string, fetcher: typeof fetch): Promise<T> {
  const res = await fetcher(url, { headers: { authorization: `Bearer ${token}` } });
  if (!res.ok) throw new ErroDrive(res.status, `Google Drive respondeu ${res.status}.`);
  return (await res.json()) as T;
}

function exigirId(id: string) {
  if (id !== "root" && !ID_VALIDO.test(id)) throw new ErroDrive(400, "Pasta inválida.");
}

/**
 * Itens de uma pasta ("root" = Meu Drive), pastas primeiro, todas as páginas.
 * Antes de listar confere a pasta: sem acesso (ou link de arquivo) vira ErroDrive 404,
 * porque a listagem por `in parents` devolveria só uma lista vazia.
 */
export async function listarPasta(token: string, pastaId: string, fetcher: typeof fetch = fetch): Promise<ItemDrive[]> {
  exigirId(pastaId);
  if (pastaId !== "root") {
    const meta = await get<{ mimeType?: string }>(
      token,
      `${API}/files/${pastaId}?fields=mimeType&supportsAllDrives=true`,
      fetcher,
    );
    if (meta.mimeType !== MIME_PASTA) throw new ErroDrive(404, "Não é uma pasta do Google Drive.");
  }
  const itens: ItemDrive[] = [];
  let pagina: string | undefined;
  do {
    const q = new URLSearchParams({
      q: `'${pastaId}' in parents and trashed=false`,
      fields: "nextPageToken,files(id,name,mimeType,webViewLink,modifiedTime)",
      pageSize: "1000",
      orderBy: "folder,name",
      supportsAllDrives: "true",
      includeItemsFromAllDrives: "true",
    });
    if (pagina) q.set("pageToken", pagina);
    const r = await get<{
      nextPageToken?: string;
      files?: { id: string; name: string; mimeType: string; webViewLink?: string; modifiedTime?: string }[];
    }>(token, `${API}/files?${q}`, fetcher);
    for (const f of r.files ?? []) {
      itens.push({
        id: f.id,
        nome: f.name,
        mimeType: f.mimeType,
        link: f.webViewLink ?? "",
        modificado: f.modifiedTime ?? "",
        pasta: f.mimeType === MIME_PASTA,
      });
    }
    pagina = r.nextPageToken;
  } while (pagina);
  return itens;
}

/** Drives compartilhados que a pessoa enxerga. */
export async function listarDrivesCompartilhados(
  token: string,
  fetcher: typeof fetch = fetch,
): Promise<{ id: string; nome: string }[]> {
  const drives: { id: string; nome: string }[] = [];
  let pagina: string | undefined;
  do {
    const q = new URLSearchParams({ pageSize: "100", fields: "nextPageToken,drives(id,name)" });
    if (pagina) q.set("pageToken", pagina);
    const r = await get<{ nextPageToken?: string; drives?: { id: string; name: string }[] }>(
      token,
      `${API}/drives?${q}`,
      fetcher,
    );
    for (const d of r.drives ?? []) drives.push({ id: d.id, nome: d.name });
    pagina = r.nextPageToken;
  } while (pagina);
  return drives;
}

/** Nome de uma pasta (ou de um drive compartilhado, cujo id também é de pasta). */
export async function nomeDaPasta(token: string, id: string, fetcher: typeof fetch = fetch): Promise<string> {
  exigirId(id);
  const r = await get<{ name: string }>(token, `${API}/files/${id}?fields=name&supportsAllDrives=true`, fetcher);
  return r.name;
}
