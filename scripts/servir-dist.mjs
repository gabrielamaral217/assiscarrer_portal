// Serve dist/client sob /assiscarrer_portal/ imitando o GitHub Pages: arquivo que existe
// sai com 200; qualquer outro caminho devolve 404.html (com status 404, como no Pages).
// Uso: npm run build com VITE_BASE_PATH=/assiscarrer_portal/, copiar _shell.html para
// index.html/404.html (o workflow do Pages faz isso) e `node scripts/servir-dist.mjs`.
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize, resolve, sep } from "node:path";

const PREFIXO = process.env.PREFIXO ?? "/assiscarrer_portal/";
const PORTA = Number(process.env.PORT ?? 4173);
const RAIZ = resolve(process.argv[2] ?? "dist/client");

const TIPOS = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
};

async function arquivo(caminho) {
  try {
    const info = await stat(caminho);
    return info.isFile() ? caminho : null;
  } catch {
    return null;
  }
}

createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", "http://localhost");
  let alvo = null;
  let status = 200;

  if (url.pathname.startsWith(PREFIXO)) {
    let relativo;
    try {
      relativo = decodeURIComponent(url.pathname.slice(PREFIXO.length));
    } catch {
      res.writeHead(400).end("caminho inválido");
      return;
    }
    const caminho = normalize(join(RAIZ, relativo));
    if (caminho === RAIZ || caminho.startsWith(RAIZ + sep)) {
      alvo =
        (await arquivo(caminho)) ??
        (url.pathname.endsWith("/") ? await arquivo(join(caminho, "index.html")) : null);
    }
  }
  if (!alvo) {
    alvo = await arquivo(join(RAIZ, "404.html"));
    status = 404;
  }
  if (!alvo) {
    res.writeHead(404).end("sem 404.html: rode o build e copie _shell.html");
    return;
  }
  res.writeHead(status, { "content-type": TIPOS[extname(alvo)] ?? "application/octet-stream" });
  res.end(await readFile(alvo));
}).listen(PORTA, "127.0.0.1", () => console.log(`http://localhost:${PORTA}${PREFIXO}  (raiz: ${RAIZ})`));
