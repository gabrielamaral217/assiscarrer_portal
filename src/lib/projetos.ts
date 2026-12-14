import { isoLocal } from "@/lib/metricas";
import type {
  DemandaPrioridade,
  DemandaStatus,
  DemandaTipo,
  Profile,
  ProjetoEtapa,
  Task,
} from "@/lib/types/database";

export const ETAPAS: ProjetoEtapa[] = [
  "medicao_briefing",
  "estudo_3d",
  "revisao_interna",
  "render",
  "apresentacao",
  "com_cliente",
  "executivo",
  "revisao_executivo",
  "entregue",
  "pausado",
];

export const ETAPA_INFO: Record<ProjetoEtapa, { label: string; color: string }> = {
  medicao_briefing: { label: "Medição e briefing", color: "#868e96" },
  estudo_3d: { label: "Estudo 3D", color: "#1971c2" },
  revisao_interna: { label: "Revisão interna", color: "#e67700" },
  render: { label: "Render", color: "#6741d9" },
  apresentacao: { label: "Apresentação", color: "#0c8599" },
  com_cliente: { label: "Com o cliente", color: "#a96d3e" },
  executivo: { label: "Executivo", color: "#1c2d40" },
  revisao_executivo: { label: "Revisão do executivo", color: "#e67700" },
  entregue: { label: "Entregue", color: "#2f9e44" },
  pausado: { label: "Pausado", color: "#e03131" },
};

export const ETAPAS_AJUSTE: ProjetoEtapa[] = [
  "com_cliente",
  "executivo",
  "revisao_executivo",
  "entregue",
];

export function podeAjustar(etapa: ProjetoEtapa): boolean {
  return ETAPAS_AJUSTE.includes(etapa);
}

export const TIPO_DEMANDA: Record<DemandaTipo, { label: string; color: string }> = {
  estudo_3d: { label: "Estudo 3D", color: "#1971c2" },
  render: { label: "Render", color: "#6741d9" },
  apresentacao: { label: "Apresentação", color: "#0c8599" },
  executivo: { label: "Executivo", color: "#1c2d40" },
  ajuste: { label: "Ajuste", color: "#a96d3e" },
  outro: { label: "Outro", color: "#868e96" },
};

export const PRIORIDADES: DemandaPrioridade[] = ["urgente", "alta", "normal"];

export const PRIORIDADE: Record<DemandaPrioridade, { label: string; color: string }> = {
  urgente: { label: "Urgente", color: "#e03131" },
  alta: { label: "Alta", color: "#e67700" },
  normal: { label: "Normal", color: "#868e96" },
};

export const STATUS_DEMANDA: Record<DemandaStatus, { label: string; color: string }> = {
  a_fazer: { label: "A fazer", color: "#868e96" },
  fazendo: { label: "Fazendo", color: "#1971c2" },
  em_revisao: { label: "Em revisão", color: "#e67700" },
  concluida: { label: "Concluída", color: "#2f9e44" },
};

export type DemandaFila = Pick<
  Task,
  "id" | "status" | "prioridade" | "data_revisao" | "data_cliente" | "created_at" | "concluida_em" | "assignee_id"
>;

/** Data mais cedo entre revisão e cliente; sem nenhuma, vai para o fim. */
function dataChave(d: DemandaFila): string {
  const datas = [d.data_revisao, d.data_cliente].filter((x): x is string => !!x);
  return datas.length ? datas.reduce((a, b) => (a < b ? a : b)) : "9999-99-99";
}

function comparar(a: DemandaFila, b: DemandaFila): number {
  const p = PRIORIDADES.indexOf(a.prioridade) - PRIORIDADES.indexOf(b.prioridade);
  if (p) return p;
  const da = dataChave(a);
  const db = dataChave(b);
  if (da !== db) return da < db ? -1 : 1;
  return a.created_at < b.created_at ? -1 : a.created_at > b.created_at ? 1 : 0;
}

export function ordenarFila<D extends DemandaFila>(
  demandas: D[],
  hoje: Date,
): { abertas: D[]; emRevisao: D[]; concluidas: D[] } {
  const corte = new Date(hoje);
  corte.setDate(corte.getDate() - 30);
  const limite = isoLocal(corte);
  const concluidas = demandas
    .filter((d) => d.status === "concluida" && d.concluida_em && d.concluida_em.slice(0, 10) >= limite)
    .sort((a, b) => (a.concluida_em as string).localeCompare(b.concluida_em as string) * -1);
  return {
    abertas: demandas
      .filter((d) => d.status === "a_fazer" || d.status === "fazendo")
      .sort(comparar),
    emRevisao: demandas.filter((d) => d.status === "em_revisao").sort(comparar),
    concluidas,
  };
}

export function atrasada(d: DemandaFila, hoje: Date): boolean {
  if (d.status === "concluida") return false;
  const h = isoLocal(hoje);
  return (!!d.data_revisao && d.data_revisao < h) || (!!d.data_cliente && d.data_cliente < h);
}

export type Acao = { rotulo: string; para: DemandaStatus; pedeMotivo?: boolean };

export function proximasAcoes(
  status: DemandaStatus,
  papel: "responsavel" | "gestor" | "leitor",
): Acao[] {
  if (papel === "leitor") return [];
  switch (status) {
    case "a_fazer":
      return [{ rotulo: "Começar", para: "fazendo" }];
    case "fazendo":
      return [
        { rotulo: "Enviar para revisão", para: "em_revisao" },
        { rotulo: "Voltar para a fazer", para: "a_fazer" },
      ];
    case "em_revisao":
      return papel === "gestor"
        ? [
            { rotulo: "OK", para: "concluida" },
            { rotulo: "Devolver", para: "fazendo", pedeMotivo: true },
          ]
        : [{ rotulo: "Retomar", para: "fazendo" }];
    default:
      return [];
  }
}

/** Observação ao devolver: "Devolvida: motivo" no topo, mantendo a nota anterior numa nova linha. */
export function observacaoDevolvida(motivo: string, anterior: string | null): string {
  const cabecalho = `Devolvida: ${motivo.trim()}`;
  const nota = anterior?.trim();
  return nota ? `${cabecalho}\n${nota}` : cabecalho;
}

export function opcoesResponsavel(
  equipe: Profile[],
  demandas: { assignee: Profile | null }[],
): Profile[] {
  const mapa = new Map<string, Profile>();
  for (const p of equipe) if (p.ativo) mapa.set(p.id, p);
  for (const d of demandas) if (d.assignee && !mapa.has(d.assignee.id)) mapa.set(d.assignee.id, d.assignee);
  return [...mapa.values()].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
}

/** Campos do projeto que a lista usa para buscar, filtrar e ordenar. */
export type ProjetoFiltravel = {
  nome: string;
  cliente: string | null;
  etapa: ProjetoEtapa;
  responsavel_id: string | null;
  data_entrega: string | null;
  created_at: string;
};

export type OrdemProjetos = "recentes" | "nome" | "entrega";

export type FiltroProjetos = {
  busca: string;
  etapa: ProjetoEtapa | "todas";
  cliente: string; // "todos" ou o nome do cliente
  responsavel: string; // "todos", "sem" ou o id da pessoa
  ordem: OrdemProjetos;
};

const semAcento = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

export function filtrarProjetos<P extends ProjetoFiltravel>(projetos: P[], f: FiltroProjetos): P[] {
  const termo = semAcento(f.busca);
  const r = projetos.filter(
    (p) =>
      (!termo || semAcento(`${p.nome} ${p.cliente ?? ""}`).includes(termo)) &&
      (f.etapa === "todas" || p.etapa === f.etapa) &&
      (f.cliente === "todos" || p.cliente === f.cliente) &&
      (f.responsavel === "todos" ||
        (f.responsavel === "sem" ? !p.responsavel_id : p.responsavel_id === f.responsavel)),
  );
  const porNome = (a: P, b: P) => a.nome.localeCompare(b.nome, "pt-BR");
  if (f.ordem === "nome") return r.sort(porNome);
  if (f.ordem === "entrega")
    return r.sort((a, b) =>
      a.data_entrega && b.data_entrega
        ? a.data_entrega.localeCompare(b.data_entrega)
        : a.data_entrega ? -1 : b.data_entrega ? 1 : porNome(a, b),
    );
  return r.sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export function clientesDosProjetos(projetos: { cliente: string | null }[]): string[] {
  return [...new Set(projetos.map((p) => p.cliente).filter((c): c is string => !!c))].sort((a, b) =>
    a.localeCompare(b, "pt-BR"),
  );
}
