import type {
  AdsEntrada,
  AdsSaida,
  Ga4Entrada,
  Ga4Saida,
  GerarRelatorioEntrada,
  GerarRelatorioSaida,
} from "@contratos/analytics";
import { dominio } from "./rpc";

const api = dominio("analytics");

export const ga4Overview = (dados: Ga4Entrada) => api<Ga4Saida, Ga4Entrada>("ga4Overview", dados);
export const adsOverview = (dados: AdsEntrada) => api<AdsSaida, AdsEntrada>("adsOverview", dados);
export const gerarRelatorio = (dados: GerarRelatorioEntrada) =>
  api<GerarRelatorioSaida, GerarRelatorioEntrada>("gerarRelatorio", dados);
