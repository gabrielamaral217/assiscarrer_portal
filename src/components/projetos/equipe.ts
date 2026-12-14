import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Profile, Project } from "@/lib/types/database";

export type ProjetoComResp = Project & { responsavel: Profile | null };

/** Pessoas ativas, para os selects de responsável. */
export function useEquipe() {
  return useQuery({
    queryKey: ["equipe"],
    queryFn: async (): Promise<Profile[]> => {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("ativo", true)
        .order("nome");
      if (error) throw error;
      return data;
    },
  });
}

export const SELECT_PROJETO = "*, responsavel:profiles!projects_responsavel_id_fkey(*)";

/** Chaves que mostram projetos (lista, detalhe, dashboard e select da demanda); invalidar todas ao salvar/excluir. */
export function chavesProjeto(id?: string) {
  return [["projetos"], ["projetos-dashboard"], ["projetos-opcoes"], id ? ["projeto", id] : ["projeto"], ["fila"], ["demandas"]];
}
