// Edge Function `drive-retorno` (verify_jwt = false): o Google redireciona o navegador
// para cá depois do login. Quem autentica é o estado gravado por `drive.iniciarConexao`
// (uso único, 10 min), não um JWT. Nunca loga code nem tokens.
import { admin } from "../_shared/mod.ts";
import { processarRetorno, type Dependencias } from "./retorno.ts";

const deps: Dependencias = {
  async consumirEstado(estado) {
    const { data } = await admin
      .from("google_conexao_estado")
      .delete()
      .eq("estado", estado)
      .gt("expira_em", new Date().toISOString())
      .select("user_id, voltar")
      .maybeSingle();
    return (data as { user_id: string; voltar: string } | null) ?? null;
  },

  async ehAdminAtivo(userId) {
    const { data } = await admin.from("profiles").select("role, ativo").eq("id", userId).maybeSingle();
    return data?.role === "admin" && data?.ativo === true;
  },

  async trocarCode(code) {
    const res = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: Deno.env.get("GOOGLE_CLIENT_ID") ?? "",
        client_secret: Deno.env.get("GOOGLE_CLIENT_SECRET") ?? "",
        redirect_uri: `${Deno.env.get("SUPABASE_URL")}/functions/v1/drive-retorno`,
        grant_type: "authorization_code",
      }),
    });
    if (!res.ok) {
      // O corpo de erro do endpoint de token não traz tokens; só o código do erro.
      console.error("[drive-retorno] token", res.status, await res.text().catch(() => ""));
      throw new Error("troca do code falhou");
    }
    return (await res.json()) as { refresh_token?: string; id_token?: string };
  },

  async emailAtual() {
    const { data } = await admin.from("google_conexao").select("email").eq("id", "drive").maybeSingle();
    return (data?.email as string | null | undefined) ?? null;
  },

  async gravar(g) {
    const linha: Record<string, unknown> = {
      id: "drive",
      refresh_token: g.refresh_token,
      email: g.email,
      conectado_por: g.conectado_por,
      conectado_em: new Date().toISOString(),
    };
    if (!g.manterPasta) {
      linha.pasta_raiz_id = null;
      linha.pasta_raiz_nome = null;
    }
    const { error } = await admin.from("google_conexao").upsert(linha, { onConflict: "id" });
    if (error) throw new Error("falha ao gravar a conexão");
  },
};

function texto(status: number, corpo: string) {
  return new Response(corpo, { status, headers: { "content-type": "text/plain; charset=utf-8" } });
}

Deno.serve(async (req: Request) => {
  if (req.method !== "GET") return texto(405, "Método não suportado.");
  try {
    const r = await processarRetorno(new URL(req.url).searchParams, deps);
    if (r.tipo === "texto") return texto(r.status, r.corpo);
    return new Response(null, { status: 302, headers: { location: r.url } });
  } catch (e) {
    console.error("[drive-retorno]", e instanceof Error ? e.message : "erro");
    return texto(500, "Não foi possível concluir a conexão. Volte ao portal e tente de novo.");
  }
});
