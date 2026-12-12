import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Pencil, Trash2, FileText } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/portal/StatusBadge";
import { ProposalModal } from "@/components/propostas/ProposalModal";
import { supabase } from "@/integrations/supabase/client";
import { PROPOSAL_STATUS } from "@/lib/constants";
import { formatBRL, formatDate } from "@/lib/utils";
import type { Lead, Proposal } from "@/lib/types/database";

export function ProposalsView({
  propostas,
  leads,
  userId,
}: {
  propostas: Proposal[];
  leads: Lead[];
  userId: string;
}) {
  const qc = useQueryClient();
  const [aberto, setAberto] = useState(false);
  const [editando, setEditando] = useState<Proposal | null>(null);
  const nomeLead = new Map(leads.map((l) => [l.id, l.nome]));

  const excluir = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("proposals").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => toast.success("Proposta excluída."),
    onError: (e: Error) => toast.error(`Não foi possível excluir a proposta: ${e.message}`),
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ["propostas"] });
      qc.invalidateQueries({ queryKey: ["proposta"] });
    },
  });

  return (
    <>
      <div className="mb-5 flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {propostas.length} {propostas.length === 1 ? "proposta" : "propostas"}
        </p>
        <Button
          onClick={() => {
            setEditando(null);
            setAberto(true);
          }}
        >
          <Plus size={16} /> Nova proposta
        </Button>
      </div>

      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-xs text-muted-foreground">
              <th className="px-5 py-3 font-medium">Proposta</th>
              <th className="px-5 py-3 font-medium">Lead</th>
              <th className="px-5 py-3 font-medium">Valor</th>
              <th className="px-5 py-3 font-medium">Status</th>
              <th className="px-5 py-3 font-medium">Criada</th>
              <th className="px-5 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {propostas.map((p) => (
              <tr key={p.id} className="border-b border-border last:border-0">
                <td className="px-5 py-3 font-medium text-foreground">{p.titulo}</td>
                <td className="px-5 py-3 text-muted-foreground">
                  {(p.lead_id && nomeLead.get(p.lead_id)) || "—"}
                </td>
                <td className="px-5 py-3">{formatBRL(p.valor)}</td>
                <td className="px-5 py-3">
                  <StatusBadge
                    label={PROPOSAL_STATUS[p.status].label}
                    color={PROPOSAL_STATUS[p.status].color}
                    tamanho="sm"
                  />
                </td>
                <td className="px-5 py-3 text-muted-foreground">{formatDate(p.created_at)}</td>
                <td className="px-5 py-3">
                  <div className="flex items-center justify-end gap-1">
                    <Link
                      to="/propostas/$id"
                      params={{ id: p.id }}
                      className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1.5 text-xs text-foreground/80 hover:bg-surface-2"
                    >
                      <FileText size={13} /> Ver / PDF
                    </Link>
                    <button
                      aria-label={`Editar ${p.titulo}`}
                      onClick={() => {
                        setEditando(p);
                        setAberto(true);
                      }}
                      className="rounded p-1.5 text-muted-foreground hover:bg-surface-2"
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      aria-label={`Excluir ${p.titulo}`}
                      disabled={excluir.isPending}
                      onClick={() => {
                        if (confirm(`Excluir "${p.titulo}"?`)) excluir.mutate(p.id);
                      }}
                      className="rounded p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {propostas.length === 0 && (
              <tr>
                <td colSpan={6} className="px-5 py-12 text-center text-sm text-muted-foreground">
                  Nenhuma proposta ainda.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <ProposalModal
        aberto={aberto}
        proposta={editando}
        leads={leads}
        userId={userId}
        onFechar={() => setAberto(false)}
      />
    </>
  );
}
