import { describe, expect, it } from "vitest";
import { ErroDrive, idDaPasta, listarDrivesCompartilhados, listarPasta, tokenValido } from "./googleDrive";

const ID = "1AbCdEfGhIjKlMnOpQrStUvWxYz_-123";

describe("idDaPasta", () => {
  it.each([
    `https://drive.google.com/drive/folders/${ID}`,
    `https://drive.google.com/drive/folders/${ID}?usp=sharing`,
    `https://drive.google.com/drive/u/0/folders/${ID}`,
    `https://drive.google.com/drive/u/2/folders/${ID}/`,
    `https://drive.google.com/open?id=${ID}`,
  ])("aceita %s", (url) => {
    expect(idDaPasta(url)).toBe(ID);
  });

  it.each([
    null,
    "",
    "lixo",
    `https://drive.google.com/file/d/${ID}/view`,
    `https://docs.google.com/document/d/${ID}/edit`,
    "https://drive.google.com/drive/folders/abc'or'1",
    `https://evil.example/drive/folders/${ID}`,
  ])("recusa %s", (url) => {
    expect(idDaPasta(url)).toBeNull();
  });
});

describe("tokenValido", () => {
  const agora = 1_000_000;
  it("null não vale", () => expect(tokenValido(null, agora)).toBe(false));
  it("vencido não vale", () => expect(tokenValido({ expiraEm: agora - 1 }, agora)).toBe(false));
  it("dentro da folga de 60 s não vale", () =>
    expect(tokenValido({ expiraEm: agora + 59_000 }, agora)).toBe(false));
  it("com folga vale", () => expect(tokenValido({ expiraEm: agora + 61_000 }, agora)).toBe(true));
});

function resposta(corpo: unknown, status = 200) {
  return Promise.resolve(new Response(JSON.stringify(corpo), { status }));
}

describe("listarPasta", () => {
  it("confere a pasta, segue as páginas, marca pastas e manda o token", async () => {
    const urls: string[] = [];
    const auth: (string | null)[] = [];
    let paginas = 0;
    const fetcher = (url: RequestInfo | URL, init?: RequestInit) => {
      urls.push(String(url));
      auth.push(new Headers(init?.headers).get("authorization"));
      if (!String(url).includes("/files?")) return resposta({ mimeType: "application/vnd.google-apps.folder" });
      return ++paginas === 1
        ? resposta({
            nextPageToken: "p2",
            files: [{ id: "a", name: "Pasta A", mimeType: "application/vnd.google-apps.folder" }],
          })
        : resposta({
            files: [{ id: "b", name: "planta.pdf", mimeType: "application/pdf", webViewLink: "https://x", modifiedTime: "2026-12-01T10:00:00Z" }],
          });
    };
    const itens = await listarPasta("tok", ID, fetcher as typeof fetch);
    expect(itens).toEqual([
      { id: "a", nome: "Pasta A", mimeType: "application/vnd.google-apps.folder", link: "", modificado: "", pasta: true },
      { id: "b", nome: "planta.pdf", mimeType: "application/pdf", link: "https://x", modificado: "2026-12-01T10:00:00Z", pasta: false },
    ]);
    expect(urls).toHaveLength(3);
    expect(new URL(urls[0]).pathname).toBe(`/drive/v3/files/${ID}`);
    expect(new URL(urls[0]).searchParams.get("supportsAllDrives")).toBe("true");
    expect(new URL(urls[1]).searchParams.get("q")).toBe(`'${ID}' in parents and trashed=false`);
    expect(new URL(urls[1]).searchParams.get("pageSize")).toBe("1000");
    expect(new URL(urls[1]).searchParams.get("includeItemsFromAllDrives")).toBe("true");
    expect(new URL(urls[2]).searchParams.get("pageToken")).toBe("p2");
    expect(auth).toEqual(["Bearer tok", "Bearer tok", "Bearer tok"]);
  });

  it("pasta que a pessoa não enxerga vira ErroDrive 404 antes de listar", async () => {
    const urls: string[] = [];
    const erro = await listarPasta("tok", ID, ((u: RequestInfo | URL) => {
      urls.push(String(u));
      return resposta({ error: {} }, 404);
    }) as typeof fetch).catch((e) => e);
    expect(erro).toBeInstanceOf(ErroDrive);
    expect(erro.status).toBe(404);
    expect(urls).toHaveLength(1);
  });

  it("link que aponta para arquivo (não pasta) vira ErroDrive 404", async () => {
    const urls: string[] = [];
    const erro = await listarPasta("tok", ID, ((u: RequestInfo | URL) => {
      urls.push(String(u));
      return resposta({ mimeType: "application/pdf" });
    }) as typeof fetch).catch((e) => e);
    expect(erro).toBeInstanceOf(ErroDrive);
    expect(erro.status).toBe(404);
    expect(urls).toHaveLength(1);
  });

  it("aceita root", async () => {
    let url = "";
    await listarPasta("tok", "root", ((u: RequestInfo | URL) => {
      url = String(u);
      return resposta({ files: [] });
    }) as typeof fetch);
    expect(new URL(url).searchParams.get("q")).toBe("'root' in parents and trashed=false");
  });

  it("401 vira ErroDrive 401", async () => {
    const erro = await listarPasta("tok", ID, (() => resposta({ error: {} }, 401)) as typeof fetch).catch((e) => e);
    expect(erro).toBeInstanceOf(ErroDrive);
    expect(erro.status).toBe(401);
  });

  it("id inválido lança antes de chamar a API", async () => {
    let chamou = false;
    await expect(
      listarPasta("tok", "x' or '1", (() => {
        chamou = true;
        return resposta({});
      }) as typeof fetch),
    ).rejects.toThrow();
    expect(chamou).toBe(false);
  });
});

describe("listarDrivesCompartilhados", () => {
  it("segue as páginas", async () => {
    let n = 0;
    const fetcher = () =>
      ++n === 1
        ? resposta({ nextPageToken: "p2", drives: [{ id: "d1", name: "Projetos" }] })
        : resposta({ drives: [{ id: "d2", name: "Comercial" }] });
    expect(await listarDrivesCompartilhados("tok", fetcher as typeof fetch)).toEqual([
      { id: "d1", nome: "Projetos" },
      { id: "d2", nome: "Comercial" },
    ]);
  });
});
