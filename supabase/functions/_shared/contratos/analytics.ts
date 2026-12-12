// Contrato do domínio `analytics`. Só tipo (lido pelo Deno e pelo front).

export interface Ga4Entrada {
  inicio: string; // yyyy-mm-dd
  fim: string;
}

export interface Ga4Totais {
  usuarios: number;
  sessoes: number;
  visualizacoes: number;
  conversoes: number;
}

export type Ga4Saida =
  | { configurado: false }
  | {
      configurado: true;
      totais: Ga4Totais;
      porDia: { data: string; usuarios: number; sessoes: number }[];
      canais: { canal: string; sessoes: number }[];
    };

export interface AdsEntrada {
  inicio: string;
  fim: string;
}

export type AdsSaida =
  | { configurado: false }
  | {
      configurado: true;
      totais: { custo: number; cliques: number; impressoes: number; conversoes: number };
      campanhas: { nome: string; custo: number; cliques: number; conversoes: number }[];
    };

export interface GerarRelatorioEntrada {
  titulo?: string;
  periodo_inicio: string;
  periodo_fim: string;
}

export interface GerarRelatorioSaida {
  id: string;
}
