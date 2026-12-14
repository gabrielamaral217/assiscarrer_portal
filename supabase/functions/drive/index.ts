// Edge Function `drive`: lista arquivos presos à pasta raiz e cuida da conexão
// do Google feita pelo portal (só admin). A conexão do portal tem prioridade sobre
// os secrets antigos (GOOGLE_REFRESH_TOKEN + DRIVE_ROOT_FOLDER_ID).
import {
  admin,
  chamarGoogle,
  ErroHttp,
  exigirPapel,
  servir,
  trocarRefresh,
  type Acao,
} from "../_shared/mod.ts";
import { novoEstado, urlAutorizacao, voltarPermitido } from "../_shared/oauth.ts";
import type {
  DefinirRaizEntrada,
  DefinirRaizSaida,
  IniciarConexaoEntrada,
  IniciarConexaoSaida,
  ListarArquivosEntrada,
  ListarArquivosSaida,
  ListarPastasEntrada,
  ListarPastasSaida,
  StatusConexaoSaida,
} from "../_shared/contratos/drive.ts";
import { deveRevogar, fonteDrive, type ConexaoGravada } from "./conexao.ts";
import { caminhoAteRaiz } from "./raiz.ts";

const API = "https://www.googleapis.com/drive/v3";
const MSG = "Falha ao consultar o Google Drive.";
const PASTA = "application/vnd.google-apps.folder";
const RECONECTE = "Reconecte o Google Drive em Administração.";
const comum = "supportsAllDrives=true";

interface Meta {
  id: string;
  name: string;
  parents?: string[];
}

interface LinhaConexao extends ConexaoGravada {
  email: string | null;
  conectado_em: string;
  pasta_raiz_nome: string | null;
}

/** O id entra no `q` e na URL; só aceita o alfabeto de ids do Drive. */
function exigirIdValido(id: string) {
  if (!/^[A-Za-z0-9_-]{5,128}$/.test(id)) throw new ErroHttp(400, "Pasta inválida.");
}

async function lerConexao(): Promise<LinhaConexao | null> {
  const { data, error } = await admin
    .from("google_conexao")
    .select("refresh_token, pasta_raiz_id, pasta_raiz_nome, email, conectado_em")
    .eq("id", "drive")
    .maybeSingle();
  if (error) throw new ErroHttp(500, "Falha ao ler a conexão do Drive.");
  return data as LinhaConexao | null;
}

function cliente(token: string) {
  return <T>(url: string) => chamarGoogle<T>(url, { headers: { authorization: `Bearer ${token}` } }, MSG);
}

/** Access token da conexão do portal (para as ações de admin). */
async function tokenDaConexao(): Promise<{ token: string; conexao: LinhaConexao }> {
  const conexao = await lerConexao();
  if (!conexao) throw new ErroHttp(409, "O Google Drive não está conectado.");
  return { token: await trocarRefresh(conexao.refresh_token, RECONECTE), conexao };
}

// ---------------------------------------------------------------------------
// Listagem (todos os papéis)
// ---------------------------------------------------------------------------
const listarArquivos: Acao<ListarArquivosEntrada, ListarArquivosSaida> = async ({ dados, ctx }) => {
  await exigirPapel(ctx, "admin", "marketing", "arquiteta");

  const fonte = fonteDrive(await lerConexao(), (k) => Deno.env.get(k));
  if (!fonte) return { configurado: false };
  if (!fonte.raiz) return { configurado: false, motivo: "sem_pasta" };
  const raiz = fonte.raiz;
  const token = await trocarRefresh(fonte.refresh, RECONECTE);

  const folderId = dados?.folderId || raiz;
  exigirIdValido(folderId);

  const get = cliente(token);
  const metas = new Map<string, Meta>();
  const meta = async (id: string) => {
    let m = metas.get(id);
    if (!m) {
      m = await get<Meta>(`${API}/files/${id}?fields=id,name,parents&${comum}`);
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
    `${API}/files?q=${q}&fields=${fields}&pageSize=100&orderBy=${encodeURIComponent("folder,name")}&${comum}&includeItemsFromAllDrives=true`,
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

// ---------------------------------------------------------------------------
// Conexão pelo portal (só admin)
// ---------------------------------------------------------------------------
const statusConexao: Acao<void, StatusConexaoSaida> = async ({ ctx }) => {
  await exigirPapel(ctx, "admin");
  const c = await lerConexao();
  if (!c) {
    return {
      conectado: false,
      legado: Boolean(Deno.env.get("GOOGLE_REFRESH_TOKEN") && Deno.env.get("DRIVE_ROOT_FOLDER_ID")),
    };
  }
  return {
    conectado: true,
    email: c.email,
    conectadoEm: c.conectado_em,
    pasta: c.pasta_raiz_id ? { id: c.pasta_raiz_id, nome: c.pasta_raiz_nome ?? c.pasta_raiz_id } : null,
  };
};

const iniciarConexao: Acao<IniciarConexaoEntrada, IniciarConexaoSaida> = async ({ dados, ctx }) => {
  await exigirPapel(ctx, "admin");
  const clientId = Deno.env.get("GOOGLE_CLIENT_ID");
  if (!clientId || !Deno.env.get("GOOGLE_CLIENT_SECRET"))
    throw new ErroHttp(412, "App do Google não configurado.");

  const origens = (Deno.env.get("PORTAL_ORIGIN") ?? "").split(",");
  const voltar = String(dados?.voltar ?? "");
  if (!voltarPermitido(voltar, origens)) throw new ErroHttp(400, "Endereço de retorno inválido.");

  const estado = novoEstado();
  // Aproveita para limpar estados vencidos.
  await admin.from("google_conexao_estado").delete().lt("expira_em", new Date().toISOString());
  const { error } = await admin
    .from("google_conexao_estado")
    .insert({ estado, user_id: ctx.userId, voltar });
  if (error) throw new ErroHttp(500, "Falha ao iniciar a conexão.");

  const redirectUri = `${Deno.env.get("SUPABASE_URL")}/functions/v1/drive-retorno`;
  return { url: urlAutorizacao({ clientId, redirectUri, estado }) };
};

const listarPastas: Acao<ListarPastasEntrada, ListarPastasSaida> = async ({ dados, ctx }) => {
  await exigirPapel(ctx, "admin");
  const { token } = await tokenDaConexao();
  const get = cliente(token);
  const fields = encodeURIComponent("files(id,name)");
  const ordem = encodeURIComponent("name");
  const subpastas = async (pai: string) => {
    const q = encodeURIComponent(`'${pai}' in parents and mimeType='${PASTA}' and trashed=false`);
    const r = await get<{ files?: { id: string; name: string }[] }>(
      `${API}/files?q=${q}&fields=${fields}&pageSize=1000&orderBy=${ordem}&${comum}&includeItemsFromAllDrives=true`,
    );
    return (r.files ?? []).map((f) => ({ id: f.id, nome: f.name }));
  };

  const folderId = dados?.folderId;
  if (!folderId) {
    const [meu, drives] = await Promise.all([
      subpastas("root"),
      get<{ drives?: { id: string; name: string }[] }>(`${API}/drives?pageSize=100&fields=drives(id,name)`),
    ]);
    return {
      pasta: null,
      pastas: [
        ...(drives.drives ?? []).map((d) => ({ id: d.id, nome: d.name, drive: true as const })),
        ...meu,
      ],
    };
  }

  exigirIdValido(folderId);
  const [pasta, pastas] = await Promise.all([
    get<Meta>(`${API}/files/${folderId}?fields=id,name&${comum}`),
    subpastas(folderId),
  ]);
  return { pasta: { id: pasta.id, nome: pasta.name }, pastas };
};

const definirRaiz: Acao<DefinirRaizEntrada, DefinirRaizSaida> = async ({ dados, ctx }) => {
  await exigirPapel(ctx, "admin");
  const folderId = String(dados?.folderId ?? "");
  exigirIdValido(folderId);
  const { token } = await tokenDaConexao();
  const pasta = await cliente(token)<Meta & { mimeType?: string }>(
    `${API}/files/${folderId}?fields=id,name,mimeType&${comum}`,
  );
  if (pasta.mimeType && pasta.mimeType !== PASTA) throw new ErroHttp(400, "Escolha uma pasta.");

  const { error } = await admin
    .from("google_conexao")
    .update({ pasta_raiz_id: pasta.id, pasta_raiz_nome: pasta.name })
    .eq("id", "drive");
  if (error) throw new ErroHttp(500, "Falha ao gravar a pasta raiz.");
  return { pasta: { id: pasta.id, nome: pasta.name } };
};

const desconectar: Acao<void, { ok: true }> = async ({ ctx }) => {
  await exigirPapel(ctx, "admin");
  const conexao = await lerConexao();
  if (conexao) {
    // Melhor esforço: mesmo se o Google recusar, a conexão sai do portal.
    if (deveRevogar((k) => Deno.env.get(k))) await fetch("https://oauth2.googleapis.com/revoke", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ token: conexao.refresh_token }),
    }).catch(() => undefined);
    const { error } = await admin.from("google_conexao").delete().eq("id", "drive");
    if (error) throw new ErroHttp(500, "Falha ao desconectar.");
  }
  return { ok: true };
};

servir({ listarArquivos, statusConexao, iniciarConexao, listarPastas, definirRaiz, desconectar } as never);
