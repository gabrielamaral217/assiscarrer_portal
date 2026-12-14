import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, CalendarClock, FolderOpen, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Carregando } from "@/components/portal/Carregando";
import { StatusBadge } from "@/components/portal/StatusBadge";
import { Avatar } from "@/components/portal/Avatar";
import { UpdateComposer } from "@/components/projetos/UpdateComposer";
import { TasksBoard, type DemandaComResp } from "@/components/projetos/TasksBoard";
import { ProjectHeaderActions } from "@/components/projetos/ProjectHeaderActions";
import { SELECT_PROJETO, useEquipe, type ProjetoComResp } from "@/components/projetos/equipe";
import { supabase } from "@/integrations/supabase/client";
import { canEditarProjeto } from "@/lib/acesso";
import { PROJECT_STATUS } from "@/lib/constants";
import { exigirModulo } from "@/lib/guarda";
import { formatDate } from "@/lib/utils";
import type { Profile, ProjectUpdate } from "@/lib/types/database";

export const Route = createFileRoute("/_authenticated/trabalho/$id")({
  beforeLoad: exigirModulo("trabalho"),
  component: ProjetoDetalhe,
});

type AtualizacaoComAutor = ProjectUpdate & { autor: Profile | null };

function Voltar() {
  return (
    <Link
      to="/trabalho"
      className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
    >
      <ArrowLeft size={14} /> Voltar
    </Link>
  );
}

function ProjetoDetalhe() {
  const { id } = Route.useParams();
  const { user, profile } = Route.useRouteContext();
  const qc = useQueryClient();
  const equipe = useEquipe();

  const projeto = useQuery({
    queryKey: ["projeto", id],
    queryFn: async (): Promise<ProjetoComResp | null> => {
      const { data, error } = await supabase
        .from("projects")
        .select(SELECT_PROJETO)
        .eq("id", id)
        .maybeSingle();
      // id que não é uuid também significa "não existe"
      if (error && error.code !== "22P02") throw error;
      return error ? null : (data as unknown as ProjetoComResp | null);
    },
  });

  const atualizacoes = useQuery({
    queryKey: ["atualizacoes", id],
    enabled: !!projeto.data,
    queryFn: async (): Promise<AtualizacaoComAutor[]> => {
      const { data, error } = await supabase
        .from("project_updates")
        .select("*, autor:profiles!project_updates_autor_id_fkey(*)")
        .eq("project_id", id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as unknown as AtualizacaoComAutor[];
    },
  });

  const demandas = useQuery({
    queryKey: ["demandas", id],
    enabled: !!projeto.data,
    queryFn: async (): Promise<DemandaComResp[]> => {
      const { data, error } = await supabase
        .from("tasks")
        .select("*, assignee:profiles!tasks_assignee_id_fkey(*)")
        .eq("project_id", id)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return data as unknown as DemandaComResp[];
    },
  });

  const excluirAtualizacao = useMutation({
    mutationFn: async (uid: string) => {
      const { error } = await supabase.from("project_updates").delete().eq("id", uid);
      if (error) throw error;
    },
    onSuccess: () => toast.success("Atualização excluída."),
    onError: (e: Error) => toast.error(`Não foi possível excluir a atualização: ${e.message}`),
    onSettled: () => qc.invalidateQueries({ queryKey: ["atualizacoes", id] }),
  });

  if (projeto.isPending) return <Carregando />;
  if (projeto.error) {
    return (
      <div className="p-8">
        <p className="text-sm text-destructive">Não foi possível carregar o projeto: {projeto.error.message}</p>
      </div>
    );
  }
  if (!projeto.data) {
    return (
      <div className="mx-auto max-w-3xl p-8">
        <h1 className="font-serif text-2xl text-foreground">Projeto não encontrado</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Ele pode ter sido excluído ou o endereço está incorreto.
        </p>
        <div className="mt-4">
          <Voltar />
        </div>
      </div>
    );
  }

  const p = projeto.data;
  const cfg = PROJECT_STATUS[p.status];
  const lista = atualizacoes.data ?? [];

  return (
    <>
      <div className="border-b border-border bg-card px-8 py-5">
        <div className="mb-3">
          <Voltar />
        </div>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="font-serif text-2xl text-foreground">{p.nome}</h1>
              <StatusBadge label={cfg.label} color={cfg.color} />
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-4 text-sm text-foreground/80">
              {p.cliente && <span>{p.cliente}</span>}
              {p.data_entrega && (
                <span className="inline-flex items-center gap-1">
                  <CalendarClock size={14} /> Entrega: {formatDate(p.data_entrega)}
                </span>
              )}
              {p.responsavel && (
                <span className="inline-flex items-center gap-1.5">
                  <Avatar nome={p.responsavel.nome} url={p.responsavel.avatar_url} tamanho={22} />
                  {p.responsavel.nome}
                </span>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {p.drive_folder_url && (
              <a
                href={p.drive_folder_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border bg-card px-3 text-sm text-foreground hover:bg-muted"
              >
                <FolderOpen size={15} /> Drive
              </a>
            )}
            {canEditarProjeto(profile.role) && <ProjectHeaderActions projeto={p} equipe={equipe.data ?? []} />}
          </div>
        </div>
        {p.descricao && <p className="mt-3 max-w-3xl text-sm text-foreground/80">{p.descricao}</p>}
      </div>

      <div className="grid grid-cols-1 gap-8 p-8 lg:grid-cols-2">
        <section className="space-y-4">
          <h2 className="text-sm font-semibold text-foreground">Atualizações</h2>
          <UpdateComposer projectId={id} userId={user.id} />
          {atualizacoes.isPending ? (
            <Carregando />
          ) : atualizacoes.error ? (
            <p className="text-sm text-destructive">
              Não foi possível carregar as atualizações: {atualizacoes.error.message}
            </p>
          ) : (
            <div className="space-y-4">
              {lista.map((u) => (
                <div key={u.id} className="rounded-xl border border-border bg-card p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Avatar nome={u.autor?.nome ?? null} url={u.autor?.avatar_url} tamanho={28} />
                      <div>
                        <p className="text-sm font-medium text-foreground">{u.autor?.nome ?? "—"}</p>
                        <p className="text-[11px] text-muted-foreground">{formatDate(u.created_at)}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      aria-label="Excluir atualização"
                      onClick={() => {
                        if (confirm("Excluir esta atualização?")) excluirAtualizacao.mutate(u.id);
                      }}
                      className="rounded p-1 text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                  {u.texto && (
                    <p className="mt-3 whitespace-pre-wrap text-sm text-foreground/80">{u.texto}</p>
                  )}
                  {u.imagens.length > 0 && (
                    <div className="mt-3 grid grid-cols-3 gap-2">
                      {u.imagens.map((img) => (
                        <a key={img} href={img} target="_blank" rel="noopener noreferrer">
                          <img src={img} alt="" className="h-24 w-full rounded-lg object-cover" />
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              {lista.length === 0 && (
                <p className="py-8 text-center text-sm text-muted-foreground">Nenhuma atualização ainda.</p>
              )}
            </div>
          )}
        </section>

        <section>
          {demandas.isPending ? (
            <Carregando />
          ) : demandas.error ? (
            <p className="text-sm text-destructive">Não foi possível carregar as demandas: {demandas.error.message}</p>
          ) : (
            <TasksBoard projectId={id} demandas={demandas.data} equipe={equipe.data ?? []} />
          )}
        </section>
      </div>
    </>
  );
}
