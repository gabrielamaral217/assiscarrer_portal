import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

// Config própria dos testes: não carrega o plugin do TanStack Start (que só faz
// sentido no build). Só precisa do alias `@`.
export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      "@contratos": fileURLToPath(
        new URL("./supabase/functions/_shared/contratos", import.meta.url),
      ),
    },
  },
  test: { include: ["src/**/*.test.ts", "src/**/*.test.tsx"] },
});
