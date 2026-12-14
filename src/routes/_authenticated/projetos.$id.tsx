import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, CalendarClock, Copy, FolderOpen, HardDrive, Plus, RotateCcw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Carregando } from "@/components/portal/Carregando";
import { StatusBadge } from "@/components/portal/StatusBadge";
import { Avatar } from "@/components/portal/Avatar";
import { Button } from "@/components/ui/button";
import { UpdateComposer } from "@/components/projetos/UpdateComposer";
import { ProjectHeaderActions } from "@/components/projetos/ProjectHeaderActions";
import { TrilhaEtapas } from "@/components/projetos/TrilhaEtapas";
import { DemandaLinha } from "@/components/projetos/DemandaLinha";
import { DemandaModal } from "@/components/projetos/DemandaModal";
import { SELECT_PROJETO, chavesProjeto, useEquipe, type ProjetoComResp } from "@/components/projetos/equipe";
import { SELECT_DEMANDA, papelNaDemanda, type DemandaCompleta } from "@/components/projetos/demandas";
import { supabase } from "@/integrations/supabase/client";
import { canEditarProjeto } from "@/lib/acesso";
import { exigirModulo } from "@/lib/guarda";
import { ETAPAS, ETAPA_INFO, ordenarFila, podeAjustar } from "@/lib/projetos";
import { formatDate } from "@/lib/utils";
import type { Profile, ProjectUpdate, ProjetoEtapa } from "@/lib/types/database";

export const Route = createFileRoute("/_authenticated/projetos/$id")({
  beforeLoad: exigirModulo("projetos"),
  component: ProjetoDetalhe,
});

type AtualizacaoComAutor = ProjectUpdate & { autor: Profile | null };

const selectCls =
  "h-9 rounded-md border border-input bg-card px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-60";

function Voltar() {
  return (
    <Link
      to="/projetos"
      className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
    >
      <ArrowLeft size={14} /> Voltar
    </Link>
  );
}

function ProjetoDetalhe() {
  const { id } = Route.useParams();
  const { user, profile } = Route.useRouteContext();
  const gestor = canEditarProjeto(profile.role);
  const qc = useQueryClient();
  const equipe = useEquipe();
  const [modalDemanda, setModalDemanda] = useState<{ aberto: boolean; demanda: DemandaCompleta | null }>({
    aberto: false,
    demanda: null,
  });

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
    queryFn: async (): Promise<DemandaCompleta[]> => {
      const { data, error } = await supabase
        .from("tasks")
        .select(SELECT_DEMANDA)
        .eq("project_id", id)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return data as unknown as DemandaCompleta[];
    },
  });

  // Abertas e em revisão na ordem da fila; concluídas (todas) por último, mais recentes primeiro.
  const listaDemandas = useMemo(() => {
    const todas = demandas.data ?? [];
    const { abertas, emRevisao } = ordenarFila(todas, new Date());
    const concluidas = todas
      .filter((d) => d.status === "concluida")
      .sort((a, b) => (b.concluida_em ?? "").localeCompare(a.concluida_em ?? ""));
    return [...abertas, ...emRevisao, ...concluidas];
  }, [demandas.data]);

  const invalidarProjeto = () => {
    for (const queryKey of chavesProjeto(id)) qc.invalidateQueries({ queryKey });
  };

  const mudarEtapa = useMutation({
    mutationFn: async (etapa: ProjetoEtapa) => {
      const { error } = await supabase.from("projects").update({ etapa }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => toast.success("Etapa atualizada."),
    onError: (e: Error) => toast.error(`Não foi possível mudar a etapa: ${e.message}`),
    onSettled: invalidarProjeto,
  });

  const ajuste = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc("registrar_ajuste_cliente", { p_projeto: id });
      if (error) throw error;
      return data;
    },
    onSuccess: (rodada) => toast.success(`Rodada ${rodada} aberta`),
    onError: (e: Error) => toast.error(`Não foi possível registrar o ajuste: ${e.message}`),
    onSettled: () => {
      invalidarProjeto();
      qc.invalidateQueries({ queryKey: ["atualizacoes", id] });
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
  const cfg = ETAPA_INFO[p.etapa];
  const lista = atualizacoes.data ?? [];

  const copiarCaminho = async () => {
    if (!p.caminho_rede) return;
    try {
      await navigator.clipboard.writeText(p.caminho_rede);
      toast.success("Caminho copiado.");
    } catch {
      toast.error("Não foi possível copiar o caminho.");
    }
  };

  const pedirAjuste = () => {
    if (window.confirm(`Volta o projeto para Estudo 3D e abre a rodada ${p.rodada + 1}. Confirmar?`)) ajuste.mutate();
  };

  return (
    <>
      <div className="border-b border-border bg-card">
        {p.capa_url && (
          <div className="h-40 w-full overflow-hidden bg-muted">
            <img src={p.capa_url} alt={p.nome} className="h-full w-full object-cover" />
          </div>
        )}
        <div className="px-8 py-5">
          <div className="mb-3">
            <Voltar />
          </div>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="font-serif text-2xl text-foreground">{p.nome}</h1>
                <StatusBadge label={cfg.label} color={cfg.color} />
                {p.rodada > 1 && (
                  <span className="text-sm font-medium text-brand-terracota">Rodada {p.rodada}</span>
                )}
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
              {gestor && <ProjectHeaderActions projeto={p} equipe={equipe.data ?? []} />}
            </div>
          </div>
          {p.descricao && <p className="mt-3 max-w-3xl text-sm text-foreground/80">{p.descricao}</p>}

          <div className="mt-4">
            <TrilhaEtapas etapa={p.etapa} />
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            {p.caminho_rede && (
              <div className="inline-flex max-w-full items-center gap-2 rounded-md border border-border bg-muted/40 px-3 py-1.5 text-sm">
                <HardDrive size={15} className="shrink-0 text-muted-foreground" />
                <span className="text-muted-foreground">Caminho na rede:</span>
                <code className="truncate font-mono text-xs text-foreground">{p.caminho_rede}</code>
                <button
                  type="button"
                  aria-label="Copiar caminho na rede"
                  onClick={copiarCaminho}
                  className="rounded p-1 text-muted-foreground hover:text-foreground"
                >
                  <Copy size={14} />
                </button>
              </div>
            )}
            {gestor && (
              <>
                <label htmlFor="etapa-projeto" className="text-sm text-muted-foreground">
                  Etapa
                </label>
                <select
                  id="etapa-projeto"
                  value={p.etapa}
                  disabled={mudarEtapa.isPending || ajuste.isPending}
                  onChange={(e) => mudarEtapa.mutate(e.target.value as ProjetoEtapa)}
                  className={selectCls}
                >
                  {ETAPAS.map((e) => (
                    <option key={e} value={e}>
                      {ETAPA_INFO[e].label}
                    </option>
                  ))}
                </select>
                <Button
                  variant="outline"
                  disabled={!podeAjustar(p.etapa) || ajuste.isPending || mudarEtapa.isPending}
                  onClick={pedirAjuste}
                  title={podeAjustar(p.etapa) ? undefined : "Disponível a partir de Com o cliente"}
                >
                  <RotateCcw size={15} /> {ajuste.isPending ? "Registrando…" : "Cliente pediu ajuste"}
                </Button>
              </>
            )}
          </div>
        </div>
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
                    {(gestor || u.autor_id === user.id) && (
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
                    )}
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

        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-foreground">Demandas</h2>
            {gestor && (
              <Button size="sm" onClick={() => setModalDemanda({ aberto: true, demanda: null })}>
                <Plus size={15} /> Nova demanda
              </Button>
            )}
          </div>
          {demandas.isPending ? (
            <Carregando />
          ) : demandas.error ? (
            <p className="text-sm text-destructive">Não foi possível carregar as demandas: {demandas.error.message}</p>
          ) : listaDemandas.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">Nenhuma demanda neste projeto.</p>
          ) : (
            <div className="space-y-2">
              {listaDemandas.map((d) => (
                <DemandaLinha
                  key={d.id}
                  demanda={d}
                  papel={papelNaDemanda(profile.role, user.id, d)}
                  mostrarProjeto={false}
                  onEditar={gestor ? () => setModalDemanda({ aberto: true, demanda: d }) : undefined}
                />
              ))}
            </div>
          )}
        </section>
      </div>

      {gestor && (
        <DemandaModal
          aberto={modalDemanda.aberto}
          onFechar={() => setModalDemanda({ aberto: false, demanda: null })}
          demanda={modalDemanda.demanda}
          projetoFixo={id}
          projetos={[{ id: p.id, nome: p.nome }]}
          equipe={equipe.data ?? []}
        />
      )}
    </>
  );
}
