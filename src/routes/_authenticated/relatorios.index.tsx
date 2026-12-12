import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FileText, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Carregando } from "@/components/portal/Carregando";
import { PageHeader } from "@/components/portal/PageHeader";
import { GenerateForm } from "@/components/relatorios/GenerateForm";
import { supabase } from "@/integrations/supabase/client";
import { exigirModulo } from "@/lib/guarda";
import type { Report } from "@/lib/types/database";
import { formatDate } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/relatorios/")({
  beforeLoad: exigirModulo("relatorios"),
  component: Relatorios,
});

function Relatorios() {
  const qc = useQueryClient();
  const lista = useQuery({
    queryKey: ["relatorios"],
    queryFn: async (): Promise<Report[]> => {
      const { data, error } = await supabase
        .from("reports")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
  const excluir = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("reports").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["relatorios"] });
      toast.success("Relatório excluído.");
    },
    onError: (e: Error) => toast.error(`Não foi possível excluir o relatório: ${e.message}`),
  });

  return (
    <>
      <PageHeader titulo="Relatórios" subtitulo="Relatórios de marketing exportáveis" />
      <div className="space-y-6 p-8">
        <GenerateForm />

        <div className="overflow-hidden rounded-xl border border-border bg-card">
          <div className="border-b border-border px-6 py-4">
            <h2 className="text-sm font-semibold text-foreground">
              Relatórios gerados ({lista.data?.length ?? 0})
            </h2>
          </div>
          {lista.isPending ? (
            <Carregando />
          ) : lista.error ? (
            <p className="px-6 py-8 text-sm text-destructive">
              Não foi possível carregar os relatórios: {lista.error.message}
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {lista.data.map((r) => (
                <li key={r.id} className="flex items-center justify-between gap-4 px-6 py-4">
                  <Link
                    to="/relatorios/$id"
                    params={{ id: r.id }}
                    className="flex items-center gap-3 hover:opacity-80"
                  >
                    <FileText size={18} className="text-brand-terracota" />
                    <div>
                      <p className="font-medium text-foreground">{r.titulo}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatDate(r.periodo_inicio)} — {formatDate(r.periodo_fim)}
                      </p>
                    </div>
                  </Link>
                  <button
                    type="button"
                    aria-label={`Excluir ${r.titulo}`}
                    disabled={excluir.isPending}
                    onClick={() => {
                      if (confirm(`Excluir o relatório "${r.titulo}"?`)) excluir.mutate(r.id);
                    }}
                    className="rounded p-1.5 text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 size={14} />
                  </button>
                </li>
              ))}
              {lista.data.length === 0 && (
                <li className="px-6 py-10 text-center text-sm text-muted-foreground">
                  Nenhum relatório gerado ainda.
                </li>
              )}
            </ul>
          )}
        </div>
      </div>
    </>
  );
}
