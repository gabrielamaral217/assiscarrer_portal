import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/types/database";

function criarClient() {
  const url = import.meta.env.VITE_SUPABASE_URL;
  const chave = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !chave) {
    const faltando = [
      ...(!url ? ["VITE_SUPABASE_URL"] : []),
      ...(!chave ? ["VITE_SUPABASE_PUBLISHABLE_KEY"] : []),
    ];
    throw new Error(
      `Variável(is) de ambiente ausente(s): ${faltando.join(", ")}. Verifique o .env.local.`,
    );
  }

  // Schema `public` (o padrão): as tabelas do portal moram nele. A chave é a anon
  // (publishable); quem protege os dados é o RLS, não o segredo.
  return createClient<Database>(url, chave, {
    auth: { persistSession: true, autoRefreshToken: true },
  });
}

let _supabase: ReturnType<typeof criarClient> | undefined;

// Criado sob demanda: o build prerenderiza o shell sem as variáveis de ambiente, e
// um createClient no topo do módulo derrubaria o build.
export const supabase = new Proxy({} as ReturnType<typeof criarClient>, {
  get(_, prop, receiver) {
    if (!_supabase) _supabase = criarClient();
    return Reflect.get(_supabase, prop, receiver);
  },
});
