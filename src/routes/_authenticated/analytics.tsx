import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Activity, Eye, MousePointerClick, Target, Users } from "lucide-react";
import { BarrasHorizontais, SessoesArea } from "@/components/analytics/Charts";
import { Carregando } from "@/components/portal/Carregando";
import { ConnectCard, textoNaoConectado } from "@/components/portal/ConnectCard";
import { PageHeader } from "@/components/portal/PageHeader";
import { Input } from "@/components/ui/input";
import { adsOverview, ga4Overview } from "@/lib/analytics";
import { exigirModulo } from "@/lib/guarda";
import { isoLocal } from "@/lib/metricas";
import { formatBRL } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/analytics")({
  beforeLoad: exigirModulo("analytics"),
  component: Analytics,
});

const n = (v: number) => v.toLocaleString("pt-BR");

function periodoPadrao() {
  const fim = new Date();
  const inicio = new Date();
  inicio.setDate(inicio.getDate() - 27);
  return { inicio: isoLocal(inicio), fim: isoLocal(fim) };
}

function Kpi({ label, value, icon: Icon }: { label: string; value: string; icon: typeof Users }) {
  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-muted-foreground">{label}</span>
        <Icon size={17} className="text-brand-terracota" />
      </div>
      <p className="mt-2 font-serif text-2xl text-foreground">{value}</p>
    </div>
  );
}

function Analytics() {
  const [periodo, setPeriodo] = useState(periodoPadrao);
  const valido = !!periodo.inicio && !!periodo.fim && periodo.inicio <= periodo.fim;

  const ga4 = useQuery({
    queryKey: ["ga4", periodo.inicio, periodo.fim],
    queryFn: () => ga4Overview(periodo),
    enabled: valido,
    retry: false,
  });
  const ads = useQuery({
    queryKey: ["ads", periodo.inicio, periodo.fim],
    queryFn: () => adsOverview(periodo),
    enabled: valido,
    retry: false,
  });

  const seletor = (
    <div className="flex items-center gap-2 text-sm">
      <Input
        type="date"
        aria-label="Data inicial"
        value={periodo.inicio}
        onChange={(e) => setPeriodo((p) => ({ ...p, inicio: e.target.value }))}
        className="w-40"
      />
      <span className="text-muted-foreground">até</span>
      <Input
        type="date"
        aria-label="Data final"
        value={periodo.fim}
        onChange={(e) => setPeriodo((p) => ({ ...p, fim: e.target.value }))}
        className="w-40"
      />
    </div>
  );

  return (
    <>
      <PageHeader titulo="Analytics" subtitulo="Google Analytics e Google Ads" acoes={seletor} />
      <div className="space-y-8 p-8">
        {!valido && (
          <p className="text-sm text-destructive">
            Informe um período válido (a data inicial não pode passar da final).
          </p>
        )}

        <section>
          <h2 className="mb-3 text-sm font-semibold text-foreground">Tráfego do site · Google Analytics</h2>
          {!valido ? null : ga4.isPending ? (
            <Carregando />
          ) : ga4.error ? (
            <ConnectCard titulo="Erro ao consultar o Google Analytics" descricao={ga4.error.message} />
          ) : !ga4.data.configurado ? (
            <ConnectCard
              titulo="Conecte o Google Analytics"
              descricao="Veja as métricas de tráfego do site sem abrir o GA."
              detalhe={textoNaoConectado}
            />
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <Kpi label="Usuários" value={n(ga4.data.totais.usuarios)} icon={Users} />
                <Kpi label="Sessões" value={n(ga4.data.totais.sessoes)} icon={Activity} />
                <Kpi label="Visualizações" value={n(ga4.data.totais.visualizacoes)} icon={Eye} />
                <Kpi label="Conversões" value={n(ga4.data.totais.conversoes)} icon={Target} />
              </div>
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                <div className="rounded-xl border border-border bg-card p-5 lg:col-span-2">
                  <p className="mb-3 text-xs font-medium text-muted-foreground">Sessões por dia</p>
                  <SessoesArea data={ga4.data.porDia} />
                </div>
                <div className="rounded-xl border border-border bg-card p-5">
                  <p className="mb-3 text-xs font-medium text-muted-foreground">Canais</p>
                  <BarrasHorizontais data={ga4.data.canais} dataKey="sessoes" nameKey="canal" />
                </div>
              </div>
            </div>
          )}
        </section>

        <section>
          <h2 className="mb-3 text-sm font-semibold text-foreground">Campanhas · Google Ads</h2>
          {!valido ? null : ads.isPending ? (
            <Carregando />
          ) : ads.error ? (
            <ConnectCard titulo="Erro ao consultar o Google Ads" descricao={ads.error.message} />
          ) : !ads.data.configurado ? (
            <ConnectCard
              titulo="Conecte o Google Ads"
              descricao="Acompanhe investimento, cliques e conversões das campanhas."
              detalhe={textoNaoConectado}
            />
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <Kpi label="Investimento" value={formatBRL(ads.data.totais.custo)} icon={Target} />
                <Kpi label="Cliques" value={n(ads.data.totais.cliques)} icon={MousePointerClick} />
                <Kpi label="Impressões" value={n(ads.data.totais.impressoes)} icon={Eye} />
                <Kpi label="Conversões" value={n(ads.data.totais.conversoes)} icon={Activity} />
              </div>
              <div className="overflow-hidden rounded-xl border border-border bg-card">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border text-left text-xs text-muted-foreground">
                      <th className="px-5 py-3 font-medium">Campanha</th>
                      <th className="px-5 py-3 text-right font-medium">Investimento</th>
                      <th className="px-5 py-3 text-right font-medium">Cliques</th>
                      <th className="px-5 py-3 text-right font-medium">Conversões</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ads.data.campanhas.map((c) => (
                      <tr key={c.nome} className="border-b border-border last:border-0">
                        <td className="px-5 py-3 text-foreground">{c.nome}</td>
                        <td className="px-5 py-3 text-right">{formatBRL(c.custo)}</td>
                        <td className="px-5 py-3 text-right">{n(c.cliques)}</td>
                        <td className="px-5 py-3 text-right">{n(c.conversoes)}</td>
                      </tr>
                    ))}
                    {ads.data.campanhas.length === 0 && (
                      <tr>
                        <td colSpan={4} className="px-5 py-8 text-center text-muted-foreground">
                          Nenhuma campanha com dados no período.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
