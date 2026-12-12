import { defineConfig, type PluginOption, type UserConfig } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import tsConfigPaths from "vite-tsconfig-paths";
import { fileURLToPath } from "node:url";

// SPA estática para o GitHub Pages (mesmo molde do portal da Profix).
//
// Sem SSR: o servidor do TanStack só existe durante o build, para prerenderizar o
// shell (`dist/client/_shell.html`). O que vai para o Pages é `dist/client`.
//
// VITE_BASE_PATH existe por causa do Pages: o site fica em /<repo>/, não na raiz
// do domínio. Vite (`base`) e router (`basepath`) têm de concordar. Normalizado de
// propósito: `repo`, `/repo` e `/repo/` dão no mesmo.
const BASE_PATH = normalizarBase(process.env.VITE_BASE_PATH);

function normalizarBase(valor: string | undefined): string {
  const limpo = (valor ?? "").trim();
  if (!limpo || limpo === "/") return "/";
  return `/${limpo.replace(/^\/+|\/+$/g, "")}/`;
}

const SRC = fileURLToPath(new URL("./src", import.meta.url));

// Caminhos absolutos de propósito: o plugin resolve estes dois a partir do
// process.cwd(). Subindo o dev server de outra pasta (ex.: o launch.json do
// Claude), o routeTree.gen.ts saía com o import do router em caminho absoluto
// da máquina, e o typecheck do CI quebrava.
const ROUTES_DIR = fileURLToPath(new URL("./src/routes", import.meta.url));
const ROUTE_TREE = fileURLToPath(new URL("./src/routeTree.gen.ts", import.meta.url));

export default defineConfig((): UserConfig => {
  const plugins: PluginOption[] = [
    tailwindcss(),
    tsConfigPaths({ projects: ["./tsconfig.json"] }),
    tanstackStart({
      spa: { enabled: true },
      router: { basepath: BASE_PATH, routesDirectory: ROUTES_DIR, generatedRouteTree: ROUTE_TREE },
    }),
    viteReact(),
  ];

  return {
    base: BASE_PATH,
    plugins,
    resolve: {
      alias: { "@": SRC },
      // Duas cópias de react ou do react-query quebram os hooks em runtime.
      dedupe: [
        "react",
        "react-dom",
        "react/jsx-runtime",
        "react/jsx-dev-runtime",
        "@tanstack/react-query",
        "@tanstack/query-core",
      ],
    },
    server: { host: "::", port: 3123 },
  };
});
