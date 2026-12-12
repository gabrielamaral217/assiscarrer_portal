import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { PageHeader } from "@/components/portal/PageHeader";
import { Carregando } from "@/components/portal/Carregando";
import { CrmBoard } from "@/components/crm/CrmBoard";
import { supabase } from "@/integrations/supabase/client";
import { exigirModulo } from "@/lib/guarda";
import type { Lead } from "@/lib/types/database";

export const Route = createFileRoute("/_authenticated/crm")({
  beforeLoad: exigirModulo("crm"),
  component: Crm,
});

function Crm() {
  const { user } = Route.useRouteContext();
  const { data, isPending, error } = useQuery({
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

  return (
    <>
      <PageHeader titulo="CRM / Leads" subtitulo="Acompanhe o funil de oportunidades" />
      <div className="p-8">
        {isPending ? (
          <Carregando />
        ) : error ? (
          <p className="text-sm text-destructive">Não foi possível carregar os leads: {error.message}</p>
        ) : (
          <CrmBoard leads={data} userId={user.id} />
        )}
      </div>
    </>
  );
}
