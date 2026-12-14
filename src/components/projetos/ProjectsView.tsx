import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Plus, CalendarClock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/portal/StatusBadge";
import { Avatar } from "@/components/portal/Avatar";
import { ProjectModal } from "@/components/projetos/ProjectModal";
import type { ProjetoComResp } from "@/components/projetos/equipe";
import { PROJECT_STATUS } from "@/lib/constants";
import { formatDate } from "@/lib/utils";
import type { Profile } from "@/lib/types/database";

export function ProjectsView({
  projetos,
  equipe,
  podeEditar,
}: {
  projetos: ProjetoComResp[];
  equipe: Profile[];
  podeEditar: boolean;
}) {
  const [aberto, setAberto] = useState(false);

  return (
    <>
      <div className="mb-5 flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {projetos.length} {projetos.length === 1 ? "projeto" : "projetos"}
        </p>
        {podeEditar && (
          <Button onClick={() => setAberto(true)}>
            <Plus size={16} /> Novo projeto
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {projetos.map((p) => {
          const cfg = PROJECT_STATUS[p.status];
          return (
            <Link
              key={p.id}
              to="/trabalho/$id"
              params={{ id: p.id }}
              className="overflow-hidden rounded-xl border border-border bg-card transition hover:shadow-md"
            >
              <div className="h-36 bg-muted">
                {p.capa_url ? (
                  <img src={p.capa_url} alt={p.nome} className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full items-center justify-center font-serif text-3xl text-border">
                    {p.nome.charAt(0)}
                  </div>
                )}
              </div>
              <div className="p-4">
                <div className="mb-2 flex items-start justify-between gap-2">
                  <h3 className="font-medium text-foreground">{p.nome}</h3>
                  <StatusBadge label={cfg.label} color={cfg.color} tamanho="sm" />
                </div>
                {p.cliente && <p className="text-xs text-muted-foreground">{p.cliente}</p>}
                <div className="mt-3 flex items-center justify-between">
                  {p.data_entrega ? (
                    <span className="inline-flex items-center gap-1 text-xs text-foreground/80">
                      <CalendarClock size={13} /> {formatDate(p.data_entrega)}
                    </span>
                  ) : (
                    <span />
                  )}
                  {p.responsavel && (
                    <Avatar nome={p.responsavel.nome} url={p.responsavel.avatar_url} tamanho={26} />
                  )}
                </div>
              </div>
            </Link>
          );
        })}
        {projetos.length === 0 && (
          <p className="col-span-full py-12 text-center text-sm text-muted-foreground">
            Nenhum projeto ainda.
          </p>
        )}
      </div>

      <ProjectModal aberto={aberto} projeto={null} equipe={equipe} onFechar={() => setAberto(false)} />
    </>
  );
}
