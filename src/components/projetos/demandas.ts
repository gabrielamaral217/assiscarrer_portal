import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { canEditarProjeto } from "@/lib/acesso";
import { observacaoDevolvida } from "@/lib/projetos";
import type {
  DemandaPrioridade,
  DemandaStatus,
  DemandaTipo,
  Profile,
  Project,
  Task,
  UserRole,
} from "@/lib/types/database";

export type DemandaCompleta = Task & {
  assignee: Profile | null;
  projeto: Pick<Project, "id" | "nome" | "etapa" | "rodada"> | null;
};

export type ProjetoOpcao = Pick<Project, "id" | "nome">;

export const SELECT_DEMANDA =
  "*, assignee:profiles!tasks_assignee_id_fkey(*), projeto:projects!tasks_project_id_fkey(id, nome, etapa, rodada)";

/** Chaves que mostram demandas (fila, projeto e dashboard); invalidar todas ao mudar uma demanda. */
export function chavesDemanda(projectId?: string) {
  return [["fila"], projectId ? ["demandas", projectId] : ["demandas"], ["dashboard-demandas"]];
}

function useInvalidarDemandas() {
  const qc = useQueryClient();
  return (projectId?: string) => {
    for (const queryKey of chavesDemanda(projectId)) qc.invalidateQueries({ queryKey });
  };
}

/** Todas as demandas, para a fila. O filtro por pessoa é feito na tela. */
export function useFila() {
  return useQuery({
    queryKey: ["fila"],
    queryFn: async (): Promise<DemandaCompleta[]> => {
      const { data, error } = await supabase.from("tasks").select(SELECT_DEMANDA);
      if (error) throw error;
      return data as unknown as DemandaCompleta[];
    },
  });
}

/** Projetos (id e nome) para o select da demanda. */
export function useProjetosOpcoes() {
  return useQuery({
    queryKey: ["projetos-opcoes"],
    queryFn: async (): Promise<ProjetoOpcao[]> => {
      const { data, error } = await supabase.from("projects").select("id, nome").order("nome");
      if (error) throw error;
      return data;
    },
  });
}

/** Muda o status. Com motivo (devolução), grava a observação "Devolvida: motivo" junto. */
export function useMudarStatus() {
  const invalidar = useInvalidarDemandas();
  return useMutation({
    mutationFn: async ({ id, para, motivo, observacaoAnterior }: { id: string; para: DemandaStatus; motivo?: string; observacaoAnterior?: string | null }) => {
      const m = motivo?.trim();
      const payload: { status: DemandaStatus; observacao?: string } = { status: para };
      if (m) payload.observacao = observacaoDevolvida(m, observacaoAnterior ?? null);
      const { error } = await supabase.from("tasks").update(payload).eq("id", id);
      if (error) throw error;
    },
    onError: (e: Error) => toast.error(`Não foi possível mudar o status da demanda: ${e.message}`),
    onSettled: () => invalidar(),
  });
}

export function useSalvarObservacao() {
  const invalidar = useInvalidarDemandas();
  return useMutation({
    mutationFn: async ({ id, observacao }: { id: string; observacao: string }) => {
      const { error } = await supabase
        .from("tasks")
        .update({ observacao: observacao.trim() || null })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => toast.success("Observação salva."),
    onError: (e: Error) => toast.error(`Não foi possível salvar a observação: ${e.message}`),
    onSettled: () => invalidar(),
  });
}

export type DemandaPayload = {
  project_id: string;
  tipo: DemandaTipo;
  titulo: string;
  descricao: string | null;
  assignee_id: string;
  prioridade: DemandaPrioridade;
  data_revisao: string | null;
  data_cliente: string | null;
  status?: DemandaStatus;
};

export function useSalvarDemanda() {
  const invalidar = useInvalidarDemandas();
  return useMutation({
    mutationFn: async ({ id, payload }: { id?: string; payload: DemandaPayload }) => {
      const { error } = id
        ? await supabase.from("tasks").update(payload).eq("id", id)
        : await supabase.from("tasks").insert(payload);
      if (error) throw error;
    },
    onSuccess: (_d, { id }) => toast.success(id ? "Demanda atualizada." : "Demanda criada."),
    onError: (e: Error) => toast.error(`Não foi possível salvar a demanda: ${e.message}`),
    onSettled: () => invalidar(),
  });
}

export function useExcluirDemanda() {
  const invalidar = useInvalidarDemandas();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("tasks").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => toast.success("Demanda excluída."),
    onError: (e: Error) => toast.error(`Não foi possível excluir a demanda: ${e.message}`),
    onSettled: () => invalidar(),
  });
}

export type PapelDemanda = "responsavel" | "gestor" | "leitor";

/** Gestor manda em tudo; a responsável move a própria demanda; o resto só lê. */
export function papelNaDemanda(
  role: UserRole,
  userId: string,
  demanda: Pick<Task, "assignee_id">,
): PapelDemanda {
  if (canEditarProjeto(role)) return "gestor";
  return demanda.assignee_id === userId ? "responsavel" : "leitor";
}
