// Autenticação da requisição + os clients Supabase das Edge Functions.
import { createClient } from "jsr:@supabase/supabase-js@2";

const URL_SUPABASE = Deno.env.get("SUPABASE_URL")!;
const CHAVE_PUBLICA = Deno.env.get("SUPABASE_ANON_KEY")!;
const CHAVE_SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const OPCOES_BASE = {
  auth: { persistSession: false, autoRefreshToken: false },
} as const;

/** Service role: ignora RLS. Só para o que exige privilégio de verdade. */
export const admin = createClient(URL_SUPABASE, CHAVE_SERVICE_ROLE, OPCOES_BASE);

export type ClientePortal = typeof admin;

export interface Contexto {
  /** Client no escopo do usuário: o RLS vale normalmente. */
  supabase: ClientePortal;
  userId: string;
  claims: Record<string, unknown>;
}

export class ErroHttp extends Error {
  constructor(
    readonly status: number,
    mensagem: string,
  ) {
    super(mensagem);
  }
}

/** Valida o Bearer token e devolve o contexto (token válido e com `sub`). */
export async function autenticar(req: Request): Promise<Contexto> {
  const header = req.headers.get("authorization");
  if (!header) throw new ErroHttp(401, "Unauthorized: No authorization header provided");
  if (!header.startsWith("Bearer "))
    throw new ErroHttp(401, "Unauthorized: Only Bearer tokens are supported");

  const token = header.slice("Bearer ".length);
  if (!token) throw new ErroHttp(401, "Unauthorized: No token provided");

  const supabase = createClient(URL_SUPABASE, CHAVE_PUBLICA, {
    ...OPCOES_BASE,
    global: { headers: { Authorization: `Bearer ${token}` } },
  });

  const { data, error } = await supabase.auth.getClaims(token);
  if (error || !data?.claims) throw new ErroHttp(401, "Unauthorized: Invalid token");
  const claims = data.claims as Record<string, unknown>;
  if (!claims.sub) throw new ErroHttp(401, "Unauthorized: No user ID found in token");

  return { supabase, userId: String(claims.sub), claims };
}
