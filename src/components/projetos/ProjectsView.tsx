import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Plus, CalendarClock, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/portal/StatusBadge";
import { Avatar } from "@/components/portal/Avatar";
import { ProjectModal } from "@/components/projetos/ProjectModal";
import type { ProjetoComResp } from "@/components/projetos/equipe";
import {
  ETAPAS,
  ETAPA_INFO,
  clientesDosProjetos,
  filtrarProjetos,
  type FiltroProjetos,
  type OrdemProjetos,
} from "@/lib/projetos";
import { formatDate } from "@/lib/utils";
import type { Profile, ProjetoEtapa } from "@/lib/types/database";

const FILTRO_INICIAL: FiltroProjetos = {
  busca: "",
  etapa: "todas",
  cliente: "todos",
  responsavel: "todos",
  ordem: "recentes",
};

const selectCls =
  "h-9 max-w-52 rounded-md border border-input bg-card px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";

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
  const [f, setF] = useState<FiltroProjetos>(FILTRO_INICIAL);
  const muda = <K extends keyof FiltroProjetos>(k: K, v: FiltroProjetos[K]) => setF((x) => ({ ...x, [k]: v }));
  const visiveis = filtrarProjetos(projetos, f);
  const clientes = clientesDosProjetos(projetos);
  const filtrando =
    f.busca.trim() !== "" || f.etapa !== "todas" || f.cliente !== "todos" || f.responsavel !== "todos";

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <div className="relative min-w-56 flex-1">
          <Search size={15} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            aria-label="Buscar projeto ou cliente"
            placeholder="Buscar projeto ou cliente"
            value={f.busca}
            onChange={(e) => muda("busca", e.target.value)}
            className={`${selectCls} w-full max-w-none pl-9`}
          />
        </div>
        <select aria-label="Etapa" value={f.etapa} onChange={(e) => muda("etapa", e.target.value as FiltroProjetos["etapa"])} className={selectCls}>
          <option value="todas">Todas as etapas</option>
          {ETAPAS.map((e) => (
            <option key={e} value={e}>
              {ETAPA_INFO[e].label}
            </option>
          ))}
        </select>
        <select aria-label="Cliente" value={f.cliente} onChange={(e) => muda("cliente", e.target.value)} className={selectCls}>
          <option value="todos">Todos os clientes</option>
          {clientes.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select aria-label="Responsável" value={f.responsavel} onChange={(e) => muda("responsavel", e.target.value)} className={selectCls}>
          <option value="todos">Todos os responsáveis</option>
          <option value="sem">Sem responsável</option>
          {equipe.map((pessoa) => (
            <option key={pessoa.id} value={pessoa.id}>
              {pessoa.nome}
            </option>
          ))}
        </select>
        <select aria-label="Ordenar" value={f.ordem} onChange={(e) => muda("ordem", e.target.value as OrdemProjetos)} className={selectCls}>
          <option value="recentes">Mais recentes</option>
          <option value="nome">Nome (A–Z)</option>
          <option value="entrega">Data de entrega</option>
        </select>
        {filtrando && (
          <Button variant="ghost" size="sm" onClick={() => setF({ ...FILTRO_INICIAL, ordem: f.ordem })}>
            <X size={14} /> Limpar
          </Button>
        )}
        <p className="text-sm text-muted-foreground">
          {visiveis.length} {visiveis.length === 1 ? "projeto" : "projetos"}
        </p>
        {podeEditar && (
          <Button className="ml-auto" onClick={() => setAberto(true)}>
            <Plus size={16} /> Novo projeto
          </Button>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
        {visiveis.map((p) => {
          const cfg = ETAPA_INFO[p.etapa];
          return (
            <Link
              key={p.id}
              to="/projetos/$id"
              params={{ id: p.id }}
              className="overflow-hidden rounded-lg border border-border bg-card transition hover:shadow-md"
            >
              <div className="h-16 bg-muted">
                {p.capa_url ? (
                  <img src={p.capa_url} alt={p.nome} className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full items-center justify-center font-serif text-xl text-border">
                    {p.nome.charAt(0)}
                  </div>
                )}
              </div>
              <div className="p-2.5">
                <h3 className="truncate text-sm font-medium text-foreground" title={p.nome}>{p.nome}</h3>
                {(p.cliente || p.rodada > 1) && (
                  <p className="truncate text-xs text-muted-foreground">
                    {p.cliente}
                    {p.cliente && p.rodada > 1 && " · "}
                    {p.rodada > 1 && <span className="font-medium text-brand-terracota">Rodada {p.rodada}</span>}
                  </p>
                )}
                <div className="mt-2 flex items-center justify-between gap-1">
                  <StatusBadge label={cfg.label} color={cfg.color} tamanho="sm" />
                  {p.data_entrega && (
                    <span className="inline-flex shrink-0 items-center gap-1 text-[11px] text-foreground/80">
                      <CalendarClock size={12} /> {formatDate(p.data_entrega)}
                    </span>
                  )}
                  {p.responsavel && (
                    <Avatar nome={p.responsavel.nome} url={p.responsavel.avatar_url} tamanho={20} />
                  )}
                </div>
              </div>
            </Link>
          );
        })}
        {visiveis.length === 0 && (
          <p className="col-span-full py-12 text-center text-sm text-muted-foreground">
            {projetos.length === 0 ? "Nenhum projeto ainda." : "Nenhum projeto com esses filtros."}
          </p>
        )}
      </div>

      <ProjectModal aberto={aberto} projeto={null} equipe={equipe} onFechar={() => setAberto(false)} />
    </>
  );
}
