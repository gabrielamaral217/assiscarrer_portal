import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ChevronDown, ChevronRight, Plus } from "lucide-react";
import { PageHeader } from "@/components/portal/PageHeader";
import { Carregando } from "@/components/portal/Carregando";
import { Button } from "@/components/ui/button";
import { DemandaLinha } from "@/components/projetos/DemandaLinha";
import { DemandaModal } from "@/components/projetos/DemandaModal";
import {
  papelNaDemanda,
  useFila,
  useProjetosOpcoes,
  type DemandaCompleta,
} from "@/components/projetos/demandas";
import { useEquipe } from "@/components/projetos/equipe";
import { canEditarProjeto } from "@/lib/acesso";
import { exigirModulo } from "@/lib/guarda";
import { opcoesResponsavel, ordenarFila } from "@/lib/projetos";

export const Route = createFileRoute("/_authenticated/fila")({
  beforeLoad: exigirModulo("fila"),
  component: Fila,
});

const TODAS = "todas";

const selectCls =
  "h-9 rounded-md border border-input bg-card px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";

function Fila() {
  const { user, profile } = Route.useRouteContext();
  const gestor = canEditarProjeto(profile.role);
  const fila = useFila();
  const equipe = useEquipe();
  const projetos = useProjetosOpcoes();

  const [pessoa, setPessoa] = useState<string>(gestor ? TODAS : user.id);
  const [verConcluidas, setVerConcluidas] = useState(false);
  const [modal, setModal] = useState<{ aberto: boolean; demanda: DemandaCompleta | null }>({
    aberto: false,
    demanda: null,
  });

  const demandas = fila.data ?? [];
  const opcoes = useMemo(() => {
    const lista = opcoesResponsavel(equipe.data ?? [], demandas);
    // quem abre a fila sempre aparece no seletor, mesmo sem demanda
    return lista.some((p) => p.id === profile.id) ? lista : [...lista, profile];
  }, [equipe.data, demandas, profile]);

  const secoes = useMemo(() => {
    const daPessoa = pessoa === TODAS ? demandas : demandas.filter((d) => d.assignee_id === pessoa);
    return ordenarFila(daPessoa, new Date());
  }, [demandas, pessoa]);

  const vazia = secoes.abertas.length === 0 && secoes.emRevisao.length === 0;
  const msgVazia =
    pessoa === user.id
      ? "Nada na sua fila agora"
      : pessoa === TODAS
        ? "Nenhuma demanda aberta"
        : "Nenhuma demanda para esta pessoa";

  const linha = (d: DemandaCompleta) => (
    <DemandaLinha
      key={d.id}
      demanda={d}
      papel={papelNaDemanda(profile.role, user.id, d)}
      mostrarProjeto
      onEditar={gestor ? () => setModal({ aberto: true, demanda: d }) : undefined}
    />
  );

  return (
    <>
      <PageHeader
        titulo={gestor ? "Fila de demandas" : "Minha fila"}
        subtitulo="Por prioridade e pela data mais próxima"
        acoes={
          gestor && (
            <Button onClick={() => setModal({ aberto: true, demanda: null })}>
              <Plus size={16} /> Nova demanda
            </Button>
          )
        }
      />
      <div className="space-y-6 p-8">
        <div className="flex items-center gap-2">
          <label htmlFor="pessoa" className="text-sm text-muted-foreground">
            Pessoa
          </label>
          <select id="pessoa" value={pessoa} onChange={(e) => setPessoa(e.target.value)} className={selectCls}>
            <option value={TODAS}>Todas</option>
            {opcoes.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nome}
                {p.ativo ? "" : " (desativada)"}
              </option>
            ))}
          </select>
        </div>

        {fila.isPending ? (
          <Carregando />
        ) : fila.error ? (
          <p className="text-sm text-destructive">Não foi possível carregar a fila: {fila.error.message}</p>
        ) : (
          <>
            {vazia ? (
              <p className="rounded-xl border border-dashed border-border bg-card px-4 py-10 text-center text-sm text-muted-foreground">
                {msgVazia}
              </p>
            ) : (
              <>
                {secoes.abertas.length > 0 && (
                  <section className="space-y-2">
                    <h2 className="text-sm font-semibold text-foreground">
                      Na fila <span className="font-normal text-muted-foreground">{secoes.abertas.length}</span>
                    </h2>
                    {secoes.abertas.map(linha)}
                  </section>
                )}
                {secoes.emRevisao.length > 0 && (
                  <section className="space-y-2">
                    <h2 className="text-sm font-semibold text-foreground">
                      Aguardando revisão{" "}
                      <span className="font-normal text-muted-foreground">{secoes.emRevisao.length}</span>
                    </h2>
                    {secoes.emRevisao.map(linha)}
                  </section>
                )}
              </>
            )}

            {secoes.concluidas.length > 0 && (
              <section className="space-y-2">
                <button
                  type="button"
                  onClick={() => setVerConcluidas((v) => !v)}
                  aria-expanded={verConcluidas}
                  className="inline-flex items-center gap-1 text-sm font-semibold text-foreground"
                >
                  {verConcluidas ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                  Concluídas (30 dias){" "}
                  <span className="font-normal text-muted-foreground">{secoes.concluidas.length}</span>
                </button>
                {verConcluidas && secoes.concluidas.map(linha)}
              </section>
            )}
          </>
        )}
      </div>

      {gestor && (
        <DemandaModal
          aberto={modal.aberto}
          onFechar={() => setModal({ aberto: false, demanda: null })}
          demanda={modal.demanda}
          projetos={projetos.data ?? []}
          equipe={equipe.data ?? []}
        />
      )}
    </>
  );
}
