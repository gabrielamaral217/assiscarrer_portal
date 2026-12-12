// Edge Function `drive`: lista arquivos presos à pasta DRIVE_ROOT_FOLDER_ID.
import { ErroHttp, accessToken, chamarGoogle, exigirPapel, servir, type Acao } from "../_shared/mod.ts";
import type { ListarArquivosEntrada, ListarArquivosSaida } from "../_shared/contratos/drive.ts";
import { caminhoAteRaiz } from "./raiz.ts";

const API = "https://www.googleapis.com/drive/v3/files";
const MSG = "Falha ao consultar o Google Drive.";

interface Meta {
  id: string;
  name: string;
  parents?: string[];
}

const listarArquivos: Acao<ListarArquivosEntrada, ListarArquivosSaida> = async ({ dados, ctx }) => {
  await exigirPapel(ctx, "admin", "marketing", "arquiteta");

  const raiz = Deno.env.get("DRIVE_ROOT_FOLDER_ID");
  if (!raiz) return { configurado: false };
  const token = await accessToken();
  if (!token) return { configurado: false };

  const folderId = dados?.folderId || raiz;
  // O id entra no `q`; só aceita o alfabeto de ids do Drive.
  if (!/^[A-Za-z0-9_-]{5,128}$/.test(folderId)) throw new ErroHttp(400, "Pasta inválida.");

  const get = <T>(url: string) =>
    chamarGoogle<T>(url, { headers: { authorization: `Bearer ${token}` } }, MSG);
  const comum = "supportsAllDrives=true";

  const metas = new Map<string, Meta>();
  const meta = async (id: string) => {
    let m = metas.get(id);
    if (!m) {
      m = await get<Meta>(`${API}/${id}?fields=id,name,parents&${comum}`);
      metas.set(id, m);
    }
    return m;
  };

  // Uma única subida decide o 403 e monta o caminho: só a cadeia confirmada até a raiz.
  const cadeia = await caminhoAteRaiz(folderId, raiz, async (id) => (await meta(id)).parents ?? []);
  if (!cadeia) throw new ErroHttp(403, "Pasta fora da área do portal.");

  const pasta = await meta(folderId);

  // Caminho = ancestrais de `pasta`, da raiz até o pai imediato (vazio na raiz).
  const caminho = await Promise.all(
    cadeia.slice(0, -1).map(async (id) => ({ id, nome: (await meta(id)).name })),
  );

  const q = encodeURIComponent(`'${folderId}' in parents and trashed=false`);
  const fields = encodeURIComponent("files(id,name,mimeType,webViewLink,modifiedTime)");
  const lista = await get<{
    files?: { id: string; name: string; mimeType: string; webViewLink?: string; modifiedTime?: string }[];
  }>(
    `${API}?q=${q}&fields=${fields}&pageSize=100&orderBy=${encodeURIComponent("folder,name")}&${comum}&includeItemsFromAllDrives=true`,
  );

  return {
    configurado: true,
    pasta: { id: pasta.id, nome: pasta.name },
    caminho,
    arquivos: (lista.files ?? []).map((f) => ({
      id: f.id,
      nome: f.name,
      mimeType: f.mimeType,
      link: f.webViewLink ?? "",
      modificado: f.modifiedTime ?? "",
    })),
  };
};

servir({ listarArquivos } as never);
