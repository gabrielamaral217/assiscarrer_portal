// Despachante de ações de uma Edge Function.
// Contrato: POST { acao, dados } -> 200 { resultado } | { erro } com status.
import { autenticar, ErroHttp, type Contexto } from "./contexto.ts";
import { buscarAcao } from "./acoes.ts";

// PORTAL_ORIGIN aceita lista separada por vírgula (Pages + localhost de dev).
// Sem a variável, `*`.
const ORIGENS = (Deno.env.get("PORTAL_ORIGIN") ?? "")
  .split(",")
  .map((o) => o.trim().replace(/\/+$/, ""))
  .filter(Boolean);

const CORS_BASE = {
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  Vary: "Origin",
};

function cors(req: Request): Record<string, string> {
  if (!ORIGENS.length) return { ...CORS_BASE, "Access-Control-Allow-Origin": "*" };
  const origem = (req.headers.get("origin") ?? "").replace(/\/+$/, "");
  return {
    ...CORS_BASE,
    // Origem desconhecida: devolve a primeira; o navegador recusa.
    "Access-Control-Allow-Origin": ORIGENS.includes(origem) ? origem : ORIGENS[0],
  };
}

export type Acao<E, S> = (args: { dados: E; ctx: Contexto }) => Promise<S>;

function json(corpo: unknown, status: number, cabecalhos: Record<string, string>) {
  return new Response(JSON.stringify(corpo), {
    status,
    headers: { ...cabecalhos, "content-type": "application/json" },
  });
}

export function servir(acoes: Record<string, Acao<never, unknown>>) {
  Deno.serve(async (req: Request) => {
    const cabecalhos = cors(req);
    const responder = (corpo: unknown, status = 200) => json(corpo, status, cabecalhos);

    if (req.method === "OPTIONS") return new Response(null, { headers: cabecalhos });
    if (req.method !== "POST") return responder({ erro: "Método não suportado" }, 405);

    let acao = "";
    try {
      const corpo = (await req.json()) as { acao?: string; dados?: unknown };
      acao = corpo.acao ?? "";
      const handler = buscarAcao(acoes, acao);
      if (!handler) return responder({ erro: `Ação desconhecida: ${acao}` }, 404);

      const ctx = await autenticar(req);
      const resultado = await handler({ dados: corpo.dados as never, ctx });
      return responder({ resultado });
    } catch (e) {
      if (e instanceof ErroHttp) return responder({ erro: e.message }, e.status);
      const mensagem = e instanceof Error ? e.message : "Erro desconhecido";
      console.error(`[${acao}]`, e);
      return responder({ erro: mensagem }, 400);
    }
  });
}
