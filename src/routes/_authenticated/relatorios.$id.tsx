import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { Carregando } from "@/components/portal/Carregando";
import { PrintButton } from "@/components/portal/PrintButton";
import { supabase } from "@/integrations/supabase/client";
import { LEAD_STATUS } from "@/lib/constants";
import { exigirModulo } from "@/lib/guarda";
import type { LeadStatus, Report } from "@/lib/types/database";
import { formatBRL, formatDate } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/relatorios/$id")({
  beforeLoad: exigirModulo("relatorios"),
  component: DocumentoRelatorio,
});

type Dados = {
  totalLeads: number;
  porStatus: Record<string, number>;
  porOrigem: Record<string, number>;
  pipeline: number;
  ganhos: number;
  valorGanho: number;
  ga4: Partial<Record<"usuarios" | "sessoes" | "visualizacoes" | "conversoes", number>> | null;
  ga4Erro?: string;
};

const DADOS_VAZIOS: Dados = {
  totalLeads: 0,
  porStatus: {},
  porOrigem: {},
  pipeline: 0,
  ganhos: 0,
  valorGanho: 0,
  ga4: null,
};

function lerDados(r: Report): Dados {
  const d = r.dados;
  return d && typeof d === "object" && !Array.isArray(d)
    ? { ...DADOS_VAZIOS, ...(d as unknown as Partial<Dados>) }
    : DADOS_VAZIOS;
}

function Voltar() {
  return (
    <Link
      to="/relatorios"
      className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
    >
      <ArrowLeft size={15} /> Voltar
    </Link>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-lg border border-border p-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 font-serif text-2xl text-foreground">{value}</p>
    </div>
  );
}

const h3 = "mb-2 text-sm font-semibold uppercase tracking-wide text-brand-terracota";

function DocumentoRelatorio() {
  const { id } = Route.useParams();
  const { data, isPending, error } = useQuery({
    queryKey: ["relatorio", id],
    queryFn: async (): Promise<Report | null> => {
      const { data, error } = await supabase.from("reports").select("*").eq("id", id).maybeSingle();
      // id que não é uuid também significa "não existe"
      if (error && error.code !== "22P02") throw error;
      return error ? null : data;
    },
  });

  if (isPending) return <Carregando />;
  if (error) {
    return (
      <div className="p-8">
        <p className="text-sm text-destructive">Não foi possível carregar o relatório: {error.message}</p>
      </div>
    );
  }
  if (!data) {
    return (
      <div className="mx-auto max-w-3xl p-8">
        <h1 className="font-serif text-2xl text-foreground">Relatório não encontrado</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Ele pode ter sido excluído ou o endereço está incorreto.
        </p>
        <div className="mt-4">
          <Voltar />
        </div>
      </div>
    );
  }

  const r = data;
  const d = lerDados(r);
  const origens = Object.entries(d.porOrigem ?? {});
  const ga4 = d.ga4;
  const num = (v: number | undefined) => (v ?? 0).toLocaleString("pt-BR");

  return (
    <div className="min-h-full py-6">
      <div className="no-print mx-auto mb-4 flex max-w-3xl items-center justify-between px-4">
        <Voltar />
        <PrintButton />
      </div>

      <article className="print-doc mx-auto max-w-3xl rounded-xl border border-border bg-white p-12 shadow-sm">
        <header className="mb-8 flex items-start justify-between border-b border-border pb-6">
          <div>
            <h1 className="font-serif text-2xl text-foreground">Assis Carrer</h1>
            <p className="mt-1 text-xs tracking-wide text-muted-foreground">RELATÓRIO DE MARKETING</p>
          </div>
          <div className="text-right text-xs text-muted-foreground">
            <p>
              {formatDate(r.periodo_inicio)} — {formatDate(r.periodo_fim)}
            </p>
          </div>
        </header>

        <h2 className="font-serif text-xl text-foreground">{r.titulo}</h2>

        <section className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Stat label="Leads no período" value={d.totalLeads} />
          <Stat label="Pipeline aberto" value={formatBRL(d.pipeline)} />
          <Stat label="Negócios ganhos" value={d.ganhos} />
          <Stat label="Valor ganho" value={formatBRL(d.valorGanho)} />
        </section>

        <section className="mt-8">
          <h3 className={h3}>Funil por status</h3>
          <div className="space-y-1.5">
            {(Object.keys(LEAD_STATUS) as LeadStatus[]).map((s) => {
              const qtd = d.porStatus?.[s] ?? 0;
              const pct = d.totalLeads ? Math.round((qtd / d.totalLeads) * 100) : 0;
              return (
                <div key={s} className="flex items-center gap-3 text-sm">
                  <span className="w-32 text-foreground/80">{LEAD_STATUS[s].label}</span>
                  <div className="h-3 flex-1 overflow-hidden rounded-full bg-surface-2">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${pct}%`, backgroundColor: LEAD_STATUS[s].color }}
                    />
                  </div>
                  <span className="w-10 text-right text-foreground/80">{qtd}</span>
                </div>
              );
            })}
          </div>
        </section>

        <section className="mt-8">
          <h3 className={h3}>Origem dos leads</h3>
          <div className="flex flex-wrap gap-2">
            {origens.map(([o, qtd]) => (
              <span key={o} className="rounded-full bg-surface-2 px-3 py-1 text-xs text-foreground/80">
                {o}: <strong>{qtd}</strong>
              </span>
            ))}
            {origens.length === 0 && <span className="text-sm text-muted-foreground">Sem dados de origem.</span>}
          </div>
        </section>

        <section className="mt-8">
          <h3 className={h3}>Tráfego do site (Google Analytics)</h3>
          {ga4 ? (
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <Stat label="Usuários" value={num(ga4.usuarios)} />
              <Stat label="Sessões" value={num(ga4.sessoes)} />
              <Stat label="Visualizações" value={num(ga4.visualizacoes)} />
              <Stat label="Conversões" value={num(ga4.conversoes)} />
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              {d.ga4Erro
                ? `Dados do Google Analytics indisponíveis neste relatório: ${d.ga4Erro}`
                : "O Google Analytics não estava conectado quando este relatório foi gerado."}
            </p>
          )}
        </section>

        <footer className="mt-16 border-t border-border pt-6 text-center text-xs text-muted-foreground">
          Gerado em {formatDate(r.created_at)} · Assis Carrer Arquitetura
        </footer>
      </article>
    </div>
  );
}
