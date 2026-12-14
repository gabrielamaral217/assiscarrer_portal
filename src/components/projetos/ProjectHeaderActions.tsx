import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ProjectModal } from "@/components/projetos/ProjectModal";
import { chavesProjeto } from "@/components/projetos/equipe";
import { supabase } from "@/integrations/supabase/client";
import type { Profile, Project } from "@/lib/types/database";

export function ProjectHeaderActions({ projeto, equipe }: { projeto: Project; equipe: Profile[] }) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [aberto, setAberto] = useState(false);

  const excluir = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("projects").delete().eq("id", projeto.id);
      if (error) throw error;
    },
    onSuccess: () => {
      for (const queryKey of chavesProjeto()) qc.invalidateQueries({ queryKey });
      toast.success("Projeto excluído.");
      navigate({ to: "/trabalho" });
    },
    onError: (e: Error) => toast.error(`Não foi possível excluir o projeto: ${e.message}`),
  });

  return (
    <>
      <Button variant="outline" onClick={() => setAberto(true)}>
        <Pencil size={15} /> Editar
      </Button>
      <Button
        variant="outline"
        disabled={excluir.isPending}
        onClick={() => {
          if (confirm(`Excluir o projeto "${projeto.nome}" com suas atualizações e demandas?`)) excluir.mutate();
        }}
      >
        <Trash2 size={15} /> Excluir
      </Button>
      <ProjectModal aberto={aberto} projeto={projeto} equipe={equipe} onFechar={() => setAberto(false)} />
    </>
  );
}
