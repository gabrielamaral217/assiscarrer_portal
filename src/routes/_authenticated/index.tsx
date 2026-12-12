import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Users2, KanbanSquare, TrendingUp, CalendarClock } from "lucide-react";
import { PageHeader } from "@/components/portal/PageHeader";
import { StatusBadge } from "@/components/portal/StatusBadge";
import { Carregando } from "@/components/portal/Carregando";
import { supabase } from "@/integrations/supabase/client";
import { canAccess } from "@/lib/acesso";
import { LEAD_PIPELINE, LEAD_STATUS, PROJECT_STATUS } from "@/lib/constants";
import { resumoDashboard } from "@/lib/metricas";
import { formatBRL, formatDate } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/")({
  component: Dashboard,
});

function Dashboard() {
  const { profile } = Route.useRouteContext();
  const verCrm = canAccess(profile.role, "crm");

  const leads = useQuery({
    queryKey: ["leads"],
    enabled: verCrm,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("leads")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
  const projetos = useQuery({
    queryKey: ["projetos-dashboard"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("projects")
        .select("id, nome, cliente, status, data_entrega");
      if (error) throw error;
      return data;
    },
  });

  const erro = leads.error ?? projetos.error;
  const carregando = projetos.isPending || (verCrm && leads.isPending);
  const primeiroNome = profile.nome.split(" ")[0] || "bem-vindo";

  let corpo;
  if (erro) {
    corpo = <p className="text-sm text-destructive">Não foi possível carregar o dashboard: {erro.message}</p>;
  } else if (carregando) {
    corpo = <Carregando />;
  } else {
    const r = resumoDashboard(leads.data ?? [], projetos.data ?? [], new Date());
    const kpis = [
      { label: "Leads no total", valor: String(r.totalLeads), icon: Users2, mostrar: verCrm },
      { label: "Leads em aberto", valor: String(r.leadsAbertos), icon: TrendingUp, mostrar: verCrm },
      { label: "Pipeline estimado", valor: formatBRL(r.pipeline), icon: TrendingUp, mostrar: verCrm },
      { label: "Projetos ativos", valor: String(r.projetosAtivos), icon: KanbanSquare, mostrar: true },
    ].filter((k) => k.mostrar);
    const porId = new Map((projetos.data ?? []).map((p) => [p.id, p]));

    corpo = (
      <div className="space-y-8">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {kpis.map((k) => {
            const Icon = k.icon;
            return (
              <div key={k.label} className="rounded-xl border border-border bg-card p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-muted-foreground">{k.label}</span>
                  <Icon size={18} className="text-brand-terracota" />
                </div>
                <p className="mt-3 font-serif text-3xl text-foreground">{k.valor}</p>
              </div>
            );
          })}
        </div>

        <div className="rounded-xl border border-border bg-card p-6">
          <div className="mb-4 flex items-center gap-2">
            <CalendarClock size={18} className="text-brand-terracota" />
            <h2 className="text-sm font-semibold text-foreground">Próximas entregas</h2>
          </div>
          {r.proximasEntregas.length > 0 ? (
            <ul className="divide-y divide-border">
              {r.proximasEntregas.map((p) => (
                <li key={p.id}>
                  <Link
                    // /trabalho/$id entra na Task 3; até lá o tipo do router não o conhece.
                    to={`/trabalho/${p.id}` as "/"}
                    className="flex items-center justify-between gap-4 py-3 hover:opacity-80"
                  >
                    <div>
                      <p className="font-medium text-foreground">{p.nome}</p>
                      <p className="text-xs text-muted-foreground">{porId.get(p.id)?.cliente}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <StatusBadge
                        label={PROJECT_STATUS[p.status].label}
                        color={PROJECT_STATUS[p.status].color}
                        tamanho="sm"
                      />
                      <span className="text-xs text-foreground/80">{formatDate(p.data_entrega)}</span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="py-6 text-center text-sm text-muted-foreground">Nenhuma entrega agendada.</p>
          )}
        </div>

        {verCrm && (
          <div className="rounded-xl border border-border bg-card p-6">
            <h2 className="mb-4 text-sm font-semibold text-foreground">Funil de leads</h2>
            <div className="flex flex-wrap gap-3">
              {LEAD_PIPELINE.map((s) => (
                <div
                  key={s}
                  className="flex-1 rounded-lg border border-border bg-surface-2 p-3 text-center"
                  style={{ minWidth: 110 }}
                >
                  <p className="font-serif text-2xl" style={{ color: LEAD_STATUS[s].color }}>
                    {r.funil[s]}
                  </p>
                  <p className="mt-1 text-[11px] text-muted-foreground">{LEAD_STATUS[s].label}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <>
      <PageHeader titulo={`Olá, ${primeiroNome}`} subtitulo="Visão geral do escritório" />
      <div className="p-8">{corpo}</div>
    </>
  );
}
