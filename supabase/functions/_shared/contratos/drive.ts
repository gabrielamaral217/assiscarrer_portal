// Contrato do domínio `drive`. Só tipo (lido pelo Deno e pelo front).

export interface ListarArquivosEntrada {
  folderId?: string;
}

export interface ArquivoDrive {
  id: string;
  nome: string;
  mimeType: string;
  link: string;
  modificado: string;
}

export interface PastaDrive {
  id: string;
  nome: string;
}

export type ListarArquivosSaida =
  /** `sem_pasta`: conectado pelo portal, falta escolher a pasta raiz. */
  | { configurado: false; motivo?: "sem_pasta" }
  | {
      configurado: true;
      pasta: PastaDrive;
      caminho: PastaDrive[];
      arquivos: ArquivoDrive[];
    };

// --- Conexão pelo portal (só admin) ---

export type StatusConexaoSaida =
  /** `legado`: sem conexão pelo portal, mas os secrets antigos estão configurados. */
  | { conectado: false; legado: boolean }
  | { conectado: true; email: string | null; conectadoEm: string; pasta: PastaDrive | null };

export interface IniciarConexaoEntrada {
  voltar: string;
}

export interface IniciarConexaoSaida {
  url: string;
}

export interface ListarPastasEntrada {
  folderId?: string;
}

export interface ListarPastasSaida {
  /** null = nível inicial (Meu Drive + drives compartilhados). */
  pasta: PastaDrive | null;
  pastas: (PastaDrive & { drive?: true })[];
}

export interface DefinirRaizEntrada {
  folderId: string;
}

export interface DefinirRaizSaida {
  pasta: PastaDrive;
}
