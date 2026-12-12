import { accessToken, chamarGoogle } from "../_shared/google.ts";
import type { AdsSaida } from "../_shared/contratos/analytics.ts";

interface LinhaAds {
  campaign?: { name?: string };
  metrics?: {
    clicks?: string | number;
    impressions?: string | number;
    costMicros?: string | number;
    conversions?: string | number;
  };
}

/** Google Ads REST (v23). Datas já validadas (yyyy-mm-dd) pelo chamador. */
export async function consultarAds(inicio: string, fim: string): Promise<AdsSaida> {
  const devToken = Deno.env.get("GOOGLE_ADS_DEVELOPER_TOKEN");
  const customer = Deno.env.get("GOOGLE_ADS_CUSTOMER_ID")?.replace(/-/g, "");
  if (!devToken || !customer) return { configurado: false };
  const token = await accessToken();
  if (!token) return { configurado: false };

  const login = Deno.env.get("GOOGLE_ADS_LOGIN_CUSTOMER_ID")?.replace(/-/g, "");
  const headers: Record<string, string> = {
    authorization: `Bearer ${token}`,
    "developer-token": devToken,
    "content-type": "application/json",
  };
  if (login) headers["login-customer-id"] = login;

  const query = `SELECT campaign.name, metrics.impressions, metrics.clicks, metrics.cost_micros, metrics.conversions
FROM campaign
WHERE segments.date BETWEEN '${inicio}' AND '${fim}'
ORDER BY metrics.cost_micros DESC`;

  const corpo = await chamarGoogle<{ results?: LinhaAds[] }>(
    `https://googleads.googleapis.com/v23/customers/${customer}/googleAds:search`,
    { method: "POST", headers, body: JSON.stringify({ query }) },
    "Falha ao consultar o Google Ads.",
  );

  const totais = { custo: 0, cliques: 0, impressoes: 0, conversoes: 0 };
  const campanhas = (corpo.results ?? []).map((r) => {
    const custo = Number(r.metrics?.costMicros ?? 0) / 1_000_000;
    const cliques = Number(r.metrics?.clicks ?? 0);
    const conversoes = Number(r.metrics?.conversions ?? 0);
    totais.custo += custo;
    totais.cliques += cliques;
    totais.impressoes += Number(r.metrics?.impressions ?? 0);
    totais.conversoes += conversoes;
    return { nome: r.campaign?.name ?? "—", custo, cliques, conversoes };
  });
  return { configurado: true, totais, campanhas: campanhas.slice(0, 20) };
}
