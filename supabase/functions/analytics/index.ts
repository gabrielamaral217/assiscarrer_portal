// Edge Function `analytics`: GA4, Google Ads e geração de relatório.
import { ErroHttp, exigirPapel, servir, type Acao } from "../_shared/mod.ts";
import { exigirData, proximoDia } from "../_shared/datas.ts";
import type {
  AdsEntrada,
  AdsSaida,
  GerarRelatorioEntrada,
  GerarRelatorioSaida,
  Ga4Entrada,
  Ga4Saida,
} from "../_shared/contratos/analytics.ts";
import { consultarAds } from "./ads.ts";
import { consultarGa4 } from "./ga4.ts";
import { agregarLeads, type LeadParaRelatorio } from "./relatorio.ts";

const ga4Overview: Acao<Ga4Entrada, Ga4Saida> = async ({ dados, ctx }) => {
  await exigirPapel(ctx, "admin", "marketing");
  return consultarGa4(exigirData(dados?.inicio, "inicio"), exigirData(dados?.fim, "fim"));
};

const adsOverview: Acao<AdsEntrada, AdsSaida> = async ({ dados, ctx }) => {
  await exigirPapel(ctx, "admin", "marketing");
  return consultarAds(exigirData(dados?.inicio, "inicio"), exigirData(dados?.fim, "fim"));
};

const gerarRelatorio: Acao<GerarRelatorioEntrada, GerarRelatorioSaida> = async ({ dados, ctx }) => {
  await exigirPapel(ctx, "admin", "marketing");
  const inicio = exigirData(dados?.periodo_inicio, "periodo_inicio");
  const fim = exigirData(dados?.periodo_fim, "periodo_fim");
  const titulo = (dados.titulo ?? "").trim().slice(0, 200) || "Relatório de marketing";

  // Client do usuário: o RLS decide quais leads ele enxerga.
  const { data: leads, error: erroLeads } = await ctx.supabase
    .from("leads")
    .select("status, origem, valor_estimado")
    // Dias de Brasília (UTC-3 fixo: o Brasil não tem horário de verão desde 2019).
    .gte("created_at", `${inicio}T00:00:00-03:00`)
    .lt("created_at", `${proximoDia(fim)}T00:00:00-03:00`);
  if (erroLeads) throw new ErroHttp(400, erroLeads.message);

  // GA4 nunca impede de salvar: sem configuração ou com erro, segue com `ga4: null`.
  let ga4: Record<string, number> | null = null;
  let ga4Erro: string | undefined;
  try {
    const r = await consultarGa4(inicio, fim);
    if (r.configurado) ga4 = r.totais as unknown as Record<string, number>;
  } catch (e) {
    ga4Erro = e instanceof ErroHttp ? e.message : "Falha ao consultar o Google Analytics.";
  }

  const dadosRelatorio = {
    ...agregarLeads((leads ?? []) as LeadParaRelatorio[]),
    ga4,
    ...(ga4Erro ? { ga4Erro } : {}),
  };

  const { data, error } = await ctx.supabase
    .from("reports")
    .insert({
      titulo,
      tipo: "marketing",
      periodo_inicio: inicio,
      periodo_fim: fim,
      dados: dadosRelatorio,
      created_by: ctx.userId,
    })
    .select("id")
    .single();
  if (error || !data) throw new ErroHttp(400, error?.message ?? "Não foi possível salvar o relatório.");
  return { id: data.id as string };
};

servir({ ga4Overview, adsOverview, gerarRelatorio } as never);
