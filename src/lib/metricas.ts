import type { Lead, LeadStatus, Project } from "@/lib/types/database";
import { LEAD_PIPELINE } from "@/lib/constants";
import { atrasada, type DemandaFila } from "@/lib/projetos";

type LeadMin = Pick<Lead, "status" | "valor_estimado">;
type ProjetoMin = Pick<Project, "etapa" | "data_entrega" | "nome" | "id">;

const FECHADOS: LeadStatus[] = ["ganho", "perdido"];
const ETAPAS_ENCERRADAS = ["entregue", "pausado"];

export function isoLocal(d: Date) {
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const dia = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${dia}`;
}

/** Números do dashboard. Datas de entrega são `YYYY-MM-DD`, comparadas como texto. */
export function resumoDashboard<P extends ProjetoMin>(
  leads: LeadMin[],
  projetos: P[],
  hoje: Date,
) {
  const abertos = leads.filter((l) => !FECHADOS.includes(l.status));
  const funil = Object.fromEntries(LEAD_PIPELINE.map((s) => [s, 0])) as Record<LeadStatus, number>;
  for (const l of leads) funil[l.status] += 1;

  const limite = isoLocal(hoje);
  const proximasEntregas = projetos
    .filter((p) => !ETAPAS_ENCERRADAS.includes(p.etapa) && p.data_entrega && p.data_entrega >= limite)
    .sort((a, b) => (a.data_entrega as string).localeCompare(b.data_entrega as string))
    .slice(0, 5);

  return {
    totalLeads: leads.length,
    leadsAbertos: abertos.length,
    pipeline: abertos.reduce((s, l) => s + (l.valor_estimado ?? 0), 0),
    projetosAtivos: projetos.filter((p) => !ETAPAS_ENCERRADAS.includes(p.etapa)).length,
    proximasEntregas,
    funil,
  };
}

export function resumoMinhasDemandas(
  demandas: DemandaFila[],
  userId: string,
  hoje: Date,
): { abertas: number; atrasadas: number } {
  const minhas = demandas.filter((d) => d.assignee_id === userId && d.status !== "concluida");
  return { abertas: minhas.length, atrasadas: minhas.filter((d) => atrasada(d, hoje)).length };
}
