import type { LeadStatus } from "../_shared/contratos/tipos.ts";

export interface LeadParaRelatorio {
  status: LeadStatus;
  origem: string | null;
  valor_estimado: number | null;
}

export interface Agregado {
  totalLeads: number;
  porStatus: Record<string, number>;
  porOrigem: Record<string, number>;
  pipeline: number;
  ganhos: number;
  valorGanho: number;
}

/** Mesmas regras do antigo generateReport: pipeline = valor dos leads abertos. */
export function agregarLeads(leads: LeadParaRelatorio[]): Agregado {
  const porStatus: Record<string, number> = {};
  const porOrigem: Record<string, number> = {};
  let pipeline = 0;
  let ganhos = 0;
  let valorGanho = 0;
  for (const l of leads) {
    porStatus[l.status] = (porStatus[l.status] ?? 0) + 1;
    const o = l.origem ?? "Sem origem";
    porOrigem[o] = (porOrigem[o] ?? 0) + 1;
    if (l.status !== "ganho" && l.status !== "perdido") pipeline += l.valor_estimado ?? 0;
    if (l.status === "ganho") {
      ganhos += 1;
      valorGanho += l.valor_estimado ?? 0;
    }
  }
  return { totalLeads: leads.length, porStatus, porOrigem, pipeline, ganhos, valorGanho };
}
