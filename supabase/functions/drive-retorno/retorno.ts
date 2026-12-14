// Regras do retorno do Google (sem rede, sem banco: tudo entra por `deps`).
import { destinoRetorno, emailDoIdToken } from "../_shared/oauth.ts";

export interface Gravacao {
  refresh_token: string;
  email: string | null;
  conectado_por: string;
  /** true = mesma conta de antes: a pasta raiz escolhida continua valendo. */
  manterPasta: boolean;
}

export interface Dependencias {
  /** Apaga e devolve o estado, se existir e não tiver vencido. */
  consumirEstado(estado: string): Promise<{ user_id: string; voltar: string } | null>;
  ehAdminAtivo(userId: string): Promise<boolean>;
  trocarCode(code: string): Promise<{ refresh_token?: string; id_token?: string }>;
  /** E-mail da conexão atual, se houver. */
  emailAtual(): Promise<string | null>;
  gravar(g: Gravacao): Promise<void>;
}

export type Resposta =
  | { tipo: "redirect"; url: string }
  | { tipo: "texto"; status: number; corpo: string };

const VENCIDO = "Link de conexão vencido. Volte ao portal e tente de novo.";

export async function processarRetorno(params: URLSearchParams, deps: Dependencias): Promise<Resposta> {
  const estado = params.get("state");
  if (!estado) return { tipo: "texto", status: 400, corpo: VENCIDO };

  const salvo = await deps.consumirEstado(estado);
  if (!salvo) return { tipo: "texto", status: 400, corpo: VENCIDO };

  const erro = (motivo: string): Resposta => ({
    tipo: "redirect",
    url: destinoRetorno(salvo.voltar, "erro", motivo),
  });

  if (params.get("error")) return erro("negado");
  const code = params.get("code");
  if (!code) return erro("falha");
  if (!(await deps.ehAdminAtivo(salvo.user_id))) return erro("sem_permissao");

  let tokens: { refresh_token?: string; id_token?: string };
  try {
    tokens = await deps.trocarCode(code);
  } catch {
    return erro("falha");
  }
  if (!tokens.refresh_token) return erro("sem_refresh");

  const email = tokens.id_token ? emailDoIdToken(tokens.id_token) : null;
  const anterior = await deps.emailAtual();
  await deps.gravar({
    refresh_token: tokens.refresh_token,
    email,
    conectado_por: salvo.user_id,
    manterPasta: Boolean(email && anterior && email === anterior),
  });
  return { tipo: "redirect", url: destinoRetorno(salvo.voltar, "conectado") };
}
