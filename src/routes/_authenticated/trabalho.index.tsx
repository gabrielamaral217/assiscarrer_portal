import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { PageHeader } from "@/components/portal/PageHeader";
import { Carregando } from "@/components/portal/Carregando";
import { ProjectsView } from "@/components/projetos/ProjectsView";
import { SELECT_PROJETO, useEquipe, type ProjetoComResp } from "@/components/projetos/equipe";
import { supabase } from "@/integrations/supabase/client";
import { canEditarProjeto } from "@/lib/acesso";
import { exigirModulo } from "@/lib/guarda";

export const Route = createFileRoute("/_authenticated/trabalho/")({
  beforeLoad: exigirModulo("trabalho"),
  component: Trabalho,
});

function Trabalho() {
  const { profile } = Route.useRouteContext();
  const projetos = useQuery({
    queryKey: ["projetos"],
    queryFn: async (): Promise<ProjetoComResp[]> => {
      const { data, error } = await supabase
        .from("projects")
        .select(SELECT_PROJETO)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as unknown as ProjetoComResp[];
    },
  });
  const equipe = useEquipe();

  return (
    <>
      <PageHeader titulo="Área de trabalho" subtitulo="Projetos e demandas da equipe" />
      <div className="p-8">
        {projetos.isPending ? (
          <Carregando />
        ) : projetos.error ? (
          <p className="text-sm text-destructive">Não foi possível carregar os projetos: {projetos.error.message}</p>
        ) : (
          <ProjectsView
            projetos={projetos.data}
            equipe={equipe.data ?? []}
            podeEditar={canEditarProjeto(profile.role)}
          />
        )}
      </div>
    </>
  );
}
