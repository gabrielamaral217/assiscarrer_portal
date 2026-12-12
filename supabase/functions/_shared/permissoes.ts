// Checagem de papel com o client do USUÁRIO (RLS vale): lê o próprio perfil.
import { ErroHttp, type Contexto } from "./contexto.ts";
import type { UserRole } from "./contratos/tipos.ts";

/** Exige perfil ativo com um dos papéis. Devolve o papel do usuário. */
export async function exigirPapel(ctx: Contexto, ...papeis: UserRole[]): Promise<UserRole> {
  const { data } = await ctx.supabase
    .from("profiles")
    .select("role, ativo")
    .eq("id", ctx.userId)
    .maybeSingle();
  const role = data?.role as UserRole | undefined;
  if (!data || data.ativo !== true || !role || (papeis.length && !papeis.includes(role)))
    throw new ErroHttp(403, "Sem permissão.");
  return role;
}
