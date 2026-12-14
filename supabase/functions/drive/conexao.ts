// De onde vem o acesso ao Drive: a conexão feita pelo portal (tabela google_conexao)
// tem prioridade; sem ela, os secrets antigos (GOOGLE_REFRESH_TOKEN + DRIVE_ROOT_FOLDER_ID).

export interface ConexaoGravada {
  refresh_token: string;
  pasta_raiz_id: string | null;
}

export interface FonteDrive {
  refresh: string;
  /** null = conectado, mas ainda sem pasta raiz escolhida. */
  raiz: string | null;
}

/**
 * Revogar no Google derruba a autorização inteira da conta naquele app. Se o Analytics
 * usa um refresh dos secrets (possivelmente da mesma conta), o desconectar só apaga a
 * conexão do portal.
 */
export function deveRevogar(env: (nome: string) => string | undefined): boolean {
  return !env("GOOGLE_REFRESH_TOKEN");
}

export function fonteDrive(
  conexao: ConexaoGravada | null,
  env: (nome: string) => string | undefined,
): FonteDrive | null {
  if (conexao) return { refresh: conexao.refresh_token, raiz: conexao.pasta_raiz_id ?? null };
  const refresh = env("GOOGLE_REFRESH_TOKEN");
  const raiz = env("DRIVE_ROOT_FOLDER_ID");
  if (refresh && raiz) return { refresh, raiz };
  return null;
}
