import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { LeadModal } from "@/components/crm/LeadModal";
import { supabase } from "@/integrations/supabase/client";
import { LEAD_PIPELINE, LEAD_STATUS } from "@/lib/constants";
import { formatBRL } from "@/lib/utils";
import type { Lead, LeadStatus } from "@/lib/types/database";

export function CrmBoard({ leads, userId }: { leads: Lead[]; userId: string }) {
  const qc = useQueryClient();
  const [aberto, setAberto] = useState(false);
  const [editando, setEditando] = useState<Lead | null>(null);

  const abrirNovo = () => {
    setEditando(null);
    setAberto(true);
  };
  const abrirEdicao = (l: Lead) => {
    setEditando(l);
    setAberto(true);
  };

  const mover = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: LeadStatus }) => {
      const { error } = await supabase.from("leads").update({ status }).eq("id", id);
      if (error) throw error;
    },
    onError: (e: Error) => toast.error(`Não foi possível mover o lead: ${e.message}`),
    onSettled: () => qc.invalidateQueries({ queryKey: ["leads"] }),
  });

  const excluir = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("leads").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => toast.success("Lead excluído."),
    onError: (e: Error) => toast.error(`Não foi possível excluir o lead: ${e.message}`),
    onSettled: () => qc.invalidateQueries({ queryKey: ["leads"] }),
  });

  return (
    <>
      <div className="mb-5 flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {leads.length} {leads.length === 1 ? "lead" : "leads"} no total
        </p>
        <Button onClick={abrirNovo}>
          <Plus size={16} /> Novo lead
        </Button>
      </div>

      <div className="flex gap-4 overflow-x-auto pb-4">
        {LEAD_PIPELINE.map((status) => {
          const cfg = LEAD_STATUS[status];
          const col = leads.filter((l) => l.status === status);
          const total = col.reduce((s, l) => s + (l.valor_estimado ?? 0), 0);
          return (
            <div key={status} className="w-72 flex-shrink-0">
              <div className="mb-2 flex items-center justify-between px-1">
                <span className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <span
                    className="inline-block h-2 w-2 rounded-full"
                    style={{ backgroundColor: cfg.color }}
                  />
                  {cfg.label}
                  <span className="text-xs font-normal text-muted-foreground">{col.length}</span>
                </span>
              </div>
              {total > 0 && (
                <p className="mb-2 px-1 text-[11px] text-muted-foreground">{formatBRL(total)}</p>
              )}
              <div className="space-y-2 rounded-xl bg-surface-2 p-2">
                {col.map((l) => (
                  <div key={l.id} className="group rounded-lg border border-border bg-card p-3">
                    <div className="flex items-start justify-between gap-2">
                      <button
                        onClick={() => abrirEdicao(l)}
                        className="text-left font-medium text-foreground hover:text-brand-terracota"
                      >
                        {l.nome}
                      </button>
                      <div className="flex gap-1 opacity-0 transition group-hover:opacity-100 focus-within:opacity-100">
                        <button
                          aria-label={`Editar ${l.nome}`}
                          onClick={() => abrirEdicao(l)}
                          className="rounded p-1 text-muted-foreground hover:bg-surface-2"
                        >
                          <Pencil size={13} />
                        </button>
                        <button
                          aria-label={`Excluir ${l.nome}`}
                          disabled={excluir.isPending}
                          onClick={() => {
                            if (confirm(`Excluir o lead "${l.nome}"?`)) excluir.mutate(l.id);
                          }}
                          className="rounded p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>

                    {(l.tipo_projeto || l.origem) && (
                      <p className="mt-1 text-xs text-muted-foreground">
                        {[l.tipo_projeto, l.origem].filter(Boolean).join(" · ")}
                      </p>
                    )}
                    {l.valor_estimado != null && (
                      <p className="mt-1 text-xs font-medium text-foreground/80">
                        {formatBRL(l.valor_estimado)}
                      </p>
                    )}

                    <select
                      aria-label={`Mover ${l.nome}`}
                      value={l.status}
                      onChange={(e) => mover.mutate({ id: l.id, status: e.target.value as LeadStatus })}
                      className="mt-2 w-full rounded-md border border-border bg-surface-2 px-2 py-1 text-[11px] outline-none"
                    >
                      {LEAD_PIPELINE.map((s) => (
                        <option key={s} value={s}>
                          Mover p/ {LEAD_STATUS[s].label}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
                {col.length === 0 && (
                  <p className="px-1 py-4 text-center text-xs text-muted-foreground">—</p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <LeadModal
        aberto={aberto}
        lead={editando}
        userId={userId}
        onFechar={() => setAberto(false)}
      />
    </>
  );
}
