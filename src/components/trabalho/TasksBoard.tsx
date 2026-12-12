import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2, CalendarClock } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar } from "@/components/portal/Avatar";
import { supabase } from "@/integrations/supabase/client";
import { TASK_PIPELINE, TASK_STATUS } from "@/lib/constants";
import { formatDate } from "@/lib/utils";
import type { Profile, Task, TaskStatus } from "@/lib/types/database";

export type DemandaComResp = Task & { assignee: Profile | null };

const selectCls =
  "rounded-md border border-input bg-transparent px-2.5 py-1.5 text-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";

export function TasksBoard({
  projectId,
  demandas,
  equipe,
}: {
  projectId: string;
  demandas: DemandaComResp[];
  equipe: Profile[];
}) {
  const qc = useQueryClient();
  const [adicionando, setAdicionando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const invalidar = () => qc.invalidateQueries({ queryKey: ["demandas", projectId] });

  const adicionar = useMutation({
    mutationFn: async (fd: FormData) => {
      const titulo = String(fd.get("titulo") ?? "").trim();
      if (!titulo) throw new Error("Informe o título da demanda.");
      const { error } = await supabase.from("tasks").insert({
        project_id: projectId,
        titulo,
        assignee_id: String(fd.get("assignee_id") ?? "") || null,
        prazo: String(fd.get("prazo") ?? "") || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      setAdicionando(false);
      setErro(null);
      invalidar();
      toast.success("Demanda adicionada.");
    },
    onError: (e: Error) => {
      setErro(e.message);
      toast.error(`Não foi possível adicionar a demanda: ${e.message}`);
    },
  });

  const mover = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: TaskStatus }) => {
      const { error } = await supabase.from("tasks").update({ status }).eq("id", id);
      if (error) throw error;
    },
    onError: (e: Error) => toast.error(`Não foi possível mover a demanda: ${e.message}`),
    onSettled: invalidar,
  });

  const excluir = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("tasks").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => toast.success("Demanda excluída."),
    onError: (e: Error) => toast.error(`Não foi possível excluir a demanda: ${e.message}`),
    onSettled: invalidar,
  });

  const enviar = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErro(null);
    adicionar.mutate(new FormData(e.currentTarget));
  };

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-foreground">Demandas</h2>
        <button
          type="button"
          onClick={() => {
            setErro(null);
            setAdicionando((v) => !v);
          }}
          className="inline-flex items-center gap-1 text-xs font-medium text-brand-terracota"
        >
          <Plus size={14} /> Nova demanda
        </button>
      </div>

      {adicionando && (
        <form onSubmit={enviar} className="mb-3 flex flex-wrap items-end gap-2 rounded-xl border border-border bg-card p-3">
          <Input name="titulo" required placeholder="O que precisa ser feito?" className="h-8 flex-1 text-xs" />
          <select name="assignee_id" defaultValue="" aria-label="Responsável" className={selectCls}>
            <option value="">Responsável</option>
            {equipe.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nome}
              </option>
            ))}
          </select>
          <input name="prazo" type="date" aria-label="Prazo" className={selectCls} />
          <Button type="submit" size="sm" disabled={adicionar.isPending}>
            Adicionar
          </Button>
          {erro && (
            <span role="alert" className="w-full text-xs text-destructive">
              {erro}
            </span>
          )}
        </form>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {TASK_PIPELINE.map((status) => {
          const cfg = TASK_STATUS[status];
          const col = demandas.filter((t) => t.status === status);
          return (
            <div key={status} className="rounded-xl bg-muted p-3">
              <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-foreground">
                <span className="inline-block h-2 w-2 rounded-full" style={{ backgroundColor: cfg.color }} />
                {cfg.label}
                <span className="font-normal text-muted-foreground">{col.length}</span>
              </div>
              <div className="space-y-2">
                {col.map((t) => (
                  <div key={t.id} className="group rounded-xl border border-border bg-card p-3">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm text-foreground">{t.titulo}</p>
                      <button
                        type="button"
                        aria-label="Excluir demanda"
                        onClick={() => {
                          if (confirm(`Excluir a demanda "${t.titulo}"?`)) excluir.mutate(t.id);
                        }}
                        className="rounded p-0.5 text-muted-foreground opacity-0 transition hover:text-destructive focus-visible:opacity-100 group-hover:opacity-100"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                    <div className="mt-2 flex items-center gap-2">
                      {t.assignee && <Avatar nome={t.assignee.nome} url={t.assignee.avatar_url} tamanho={22} />}
                      {t.prazo && (
                        <span className="inline-flex items-center gap-1 text-[11px] text-foreground/80">
                          <CalendarClock size={11} /> {formatDate(t.prazo)}
                        </span>
                      )}
                    </div>
                    <select
                      aria-label="Mover demanda"
                      value={t.status}
                      onChange={(e) => mover.mutate({ id: t.id, status: e.target.value as TaskStatus })}
                      className={`${selectCls} mt-2 w-full py-1 text-[11px]`}
                    >
                      {TASK_PIPELINE.map((s) => (
                        <option key={s} value={s}>
                          {TASK_STATUS[s].label}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
                {col.length === 0 && <p className="py-3 text-center text-[11px] text-muted-foreground">—</p>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
