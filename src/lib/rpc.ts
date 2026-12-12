// Chamador tipado das Edge Functions (`POST { acao, dados }`).
// Os tipos de entrada e saída vêm de supabase/functions/_shared/contratos
// (alias `@contratos/*`), importados também pela função: o tsc acusa divergência.
import { supabase } from "@/integrations/supabase/client";

const BASE = import.meta.env?.VITE_SUPABASE_URL;

export class ErroRpc extends Error {
  constructor(
    readonly status: number,
    mensagem: string,
  ) {
    super(mensagem);
    this.name = "ErroRpc";
  }
}

export async function chamar<S, E = void>(funcao: string, acao: string, dados?: E): Promise<S> {
  const { data: sessao } = await supabase.auth.getSession();
  const token = sessao.session?.access_token;

  const res = await fetch(`${BASE}/functions/v1/${funcao}`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      // apikey é exigida pelo gateway; o Bearer identifica o usuário.
      apikey: import.meta.env?.VITE_SUPABASE_PUBLISHABLE_KEY ?? "",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ acao, dados }),
  });

  const corpo = (await res.json().catch(() => null)) as { resultado?: S; erro?: string } | null;
  if (!res.ok) throw new ErroRpc(res.status, corpo?.erro ?? `Falha na chamada ${funcao}.${acao}`);
  return corpo?.resultado as S;
}

/** Chamador de um domínio: `const api = dominio("drive"); api<Saida, Entrada>("acao", dados)`. */
export function dominio(funcao: string) {
  return <S, E = void>(acao: string, dados?: E) => chamar<S, E>(funcao, acao, dados);
}
