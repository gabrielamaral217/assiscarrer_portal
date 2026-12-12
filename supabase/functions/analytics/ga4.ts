import { accessToken, chamarGoogle } from "../_shared/google.ts";
import type { Ga4Saida } from "../_shared/contratos/analytics.ts";

interface Linha {
  dimensionValues?: { value?: string }[];
  metricValues?: { value?: string }[];
}
interface Resposta {
  rows?: Linha[];
}

const n = (v: string | undefined) => Number(v ?? 0) || 0;

/** GA4 Data API (REST). `{ configurado: false }` quando falta property ou credencial Google. */
export async function consultarGa4(inicio: string, fim: string): Promise<Ga4Saida> {
  const property = Deno.env.get("GA4_PROPERTY_ID");
  if (!property) return { configurado: false };
  const token = await accessToken();
  if (!token) return { configurado: false };

  const url = `https://analyticsdata.googleapis.com/v1beta/properties/${property}:runReport`;
  const rodar = (corpo: Record<string, unknown>) =>
    chamarGoogle<Resposta>(
      url,
      {
        method: "POST",
        headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
        body: JSON.stringify({ dateRanges: [{ startDate: inicio, endDate: fim }], ...corpo }),
      },
      "Falha ao consultar o Google Analytics.",
    );

  const [totais, dias, canais] = await Promise.all([
    rodar({
      metrics: [
        { name: "activeUsers" },
        { name: "sessions" },
        { name: "screenPageViews" },
        { name: "keyEvents" }, // antigo `conversions`; o contrato segue `conversoes`
      ],
    }),
    rodar({
      dimensions: [{ name: "date" }],
      metrics: [{ name: "activeUsers" }, { name: "sessions" }],
      orderBys: [{ dimension: { dimensionName: "date" } }],
    }),
    rodar({
      dimensions: [{ name: "sessionDefaultChannelGroup" }],
      metrics: [{ name: "sessions" }],
      orderBys: [{ metric: { metricName: "sessions" }, desc: true }],
      limit: 6,
    }),
  ]);

  const t = totais.rows?.[0]?.metricValues ?? [];
  return {
    configurado: true,
    totais: {
      usuarios: n(t[0]?.value),
      sessoes: n(t[1]?.value),
      visualizacoes: n(t[2]?.value),
      conversoes: n(t[3]?.value),
    },
    porDia: (dias.rows ?? []).map((r) => {
      const d = r.dimensionValues?.[0]?.value ?? "";
      return {
        data: `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}`,
        usuarios: n(r.metricValues?.[0]?.value),
        sessoes: n(r.metricValues?.[1]?.value),
      };
    }),
    canais: (canais.rows ?? []).map((r) => ({
      canal: r.dimensionValues?.[0]?.value ?? "—",
      sessoes: n(r.metricValues?.[0]?.value),
    })),
  };
}
