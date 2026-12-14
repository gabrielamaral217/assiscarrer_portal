import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Plus, CalendarClock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/portal/StatusBadge";
import { Avatar } from "@/components/portal/Avatar";
import { ProjectModal } from "@/components/projetos/ProjectModal";
import type { ProjetoComResp } from "@/components/projetos/equipe";
import { ETAPAS, ETAPA_INFO } from "@/lib/projetos";
import { formatDate } from "@/lib/utils";
import type { Profile, ProjetoEtapa } from "@/lib/types/database";

const selectCls =
  "h-9 rounded-md border border-input bg-card px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";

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
  const [etapa, setEtapa] = useState<ProjetoEtapa | "todas">("todas");
  const visiveis = etapa === "todas" ? projetos : projetos.filter((p) => p.etapa === etapa);

  return (
    <>
      <div className="mb-5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <label htmlFor="filtro-etapa" className="text-sm text-muted-foreground">
            Etapa
          </label>
          <select
            id="filtro-etapa"
            value={etapa}
            onChange={(e) => setEtapa(e.target.value as ProjetoEtapa | "todas")}
            className={selectCls}
          >
            <option value="todas">Todas</option>
            {ETAPAS.map((e) => (
              <option key={e} value={e}>
                {ETAPA_INFO[e].label}
              </option>
            ))}
          </select>
          <p className="text-sm text-muted-foreground">
            {visiveis.length} {visiveis.length === 1 ? "projeto" : "projetos"}
          </p>
        </div>
        {podeEditar && (
          <Button onClick={() => setAberto(true)}>
            <Plus size={16} /> Novo projeto
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {visiveis.map((p) => {
          const cfg = ETAPA_INFO[p.etapa];
          return (
            <Link
              key={p.id}
              to="/projetos/$id"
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
                {(p.cliente || p.rodada > 1) && (
                  <p className="text-xs text-muted-foreground">
                    {p.cliente}
                    {p.cliente && p.rodada > 1 && " · "}
                    {p.rodada > 1 && <span className="font-medium text-brand-terracota">Rodada {p.rodada}</span>}
                  </p>
                )}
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
        {visiveis.length === 0 && (
          <p className="col-span-full py-12 text-center text-sm text-muted-foreground">
            {projetos.length === 0 ? "Nenhum projeto ainda." : "Nenhum projeto nesta etapa."}
          </p>
        )}
      </div>

      <ProjectModal aberto={aberto} projeto={null} equipe={equipe} onFechar={() => setAberto(false)} />
    </>
  );
}
