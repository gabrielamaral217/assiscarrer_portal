import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { PageHeader } from "@/components/portal/PageHeader";
import { Carregando } from "@/components/portal/Carregando";
import { ProposalsView } from "@/components/propostas/ProposalsView";
import { supabase } from "@/integrations/supabase/client";
import { exigirModulo } from "@/lib/guarda";
import type { Lead, Proposal } from "@/lib/types/database";

export const Route = createFileRoute("/_authenticated/propostas/")({
  beforeLoad: exigirModulo("propostas"),
  component: Propostas,
});

function Propostas() {
  const { user } = Route.useRouteContext();
  const propostas = useQuery({
    queryKey: ["propostas"],
    queryFn: async (): Promise<Proposal[]> => {
      const { data, error } = await supabase
        .from("proposals")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
  // Mesma chave e mesmo formato do CRM: o cache é compartilhado.
  const leads = useQuery({
    queryKey: ["leads"],
    queryFn: async (): Promise<Lead[]> => {
      const { data, error } = await supabase
        .from("leads")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const erro = propostas.error ?? leads.error;
  return (
    <>
      <PageHeader titulo="Propostas" subtitulo="Propostas comerciais do escritório" />
      <div className="p-8">
        {propostas.isPending || leads.isPending ? (
          <Carregando />
        ) : erro ? (
          <p className="text-sm text-destructive">Não foi possível carregar as propostas: {erro.message}</p>
        ) : (
          <ProposalsView propostas={propostas.data!} leads={leads.data!} userId={user.id} />
        )}
      </div>
    </>
  );
}
