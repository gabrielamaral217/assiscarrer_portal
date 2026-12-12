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

export type ListarArquivosSaida =
  | { configurado: false }
  | {
      configurado: true;
      pasta: { id: string; nome: string };
      caminho: { id: string; nome: string }[];
      arquivos: ArquivoDrive[];
    };
