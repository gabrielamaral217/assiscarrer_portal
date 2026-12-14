import { useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { Pencil } from "lucide-react";
import { Avatar } from "@/components/portal/Avatar";
import { StatusBadge } from "@/components/portal/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ObservacaoModal } from "@/components/projetos/ObservacaoModal";
import { useMudarStatus, type DemandaCompleta, type PapelDemanda } from "@/components/projetos/demandas";
import { PRIORIDADE, STATUS_DEMANDA, TIPO_DEMANDA, atrasada, proximasAcoes, type Acao } from "@/lib/projetos";
import { isoLocal } from "@/lib/metricas";
import { cn, formatDate } from "@/lib/utils";

function Data({ rotulo, valor, vermelho }: { rotulo: string; valor: string | null; vermelho: boolean }) {
  return (
    <span className="whitespace-nowrap text-[11px] text-muted-foreground">
      {rotulo}{" "}
      <span className={cn("font-medium", vermelho ? "text-destructive" : "text-foreground/80")}>
        {formatDate(valor)}
      </span>
    </span>
  );
}

/** Uma demanda na fila ou no projeto, com as ações que o papel permite. */
export function DemandaLinha({
  demanda,
  papel,
  mostrarProjeto,
  onEditar,
}: {
  demanda: DemandaCompleta;
  papel: PapelDemanda;
  mostrarProjeto?: boolean;
  onEditar?: () => void;
}) {
  const mudar = useMudarStatus();
  const [devolvendo, setDevolvendo] = useState(false);
  const [motivo, setMotivo] = useState("");
  const [editandoObs, setEditandoObs] = useState(false);

  const hoje = new Date();
  const fim = demanda.status === "concluida";
  const h = atrasada(demanda, hoje);
  const hojeIso = isoLocal(hoje);
  const vencida = (d: string | null) => h && !!d && d < hojeIso;
  const podeObs = papel === "gestor" || (papel === "responsavel" && !fim);
  const tipo = TIPO_DEMANDA[demanda.tipo];
  const prioridade = PRIORIDADE[demanda.prioridade];
  const status = STATUS_DEMANDA[demanda.status];

  const agir = (a: Acao) => {
    if (a.pedeMotivo) {
      setMotivo("");
      setDevolvendo(true);
      return;
    }
    mudar.mutate({ id: demanda.id, para: a.para });
  };

  const devolver = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const m = motivo.trim();
    if (!m) return;
    mudar.mutate({ id: demanda.id, para: "fazendo", motivo: m }, { onSuccess: () => setDevolvendo(false) });
  };

  return (
    <div className="rounded-xl border border-border bg-card p-3">
      <div className="flex flex-wrap items-start gap-x-4 gap-y-2">
        <div className="min-w-0 flex-1 basis-64">
          {mostrarProjeto && demanda.projeto && (
            <Link
              // a rota /projetos/$id nasce na Task 5; até lá o tipo do router não a conhece
              to={"/projetos/$id" as never}
              params={{ id: demanda.projeto.id } as never}
              className="text-[11px] font-medium uppercase tracking-wide text-brand-terracota hover:underline"
            >
              {demanda.projeto.nome}
            </Link>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge label={tipo.label} color={tipo.color} tamanho="sm" />
            {onEditar ? (
              <button
                type="button"
                onClick={onEditar}
                className="text-left text-sm font-medium text-foreground hover:underline"
              >
                {demanda.titulo}
              </button>
            ) : (
              <span className="text-sm font-medium text-foreground">{demanda.titulo}</span>
            )}
          </div>
          {(demanda.observacao || podeObs) && (
            <div className="mt-1 flex items-start gap-1 text-xs text-muted-foreground">
              {demanda.observacao ? (
                <span className="whitespace-pre-line italic">{demanda.observacao}</span>
              ) : (
                <span className="text-muted-foreground/60">Sem observação</span>
              )}
              {podeObs && (
                <button
                  type="button"
                  aria-label="Editar observação"
                  onClick={() => setEditandoObs(true)}
                  className="rounded p-0.5 text-muted-foreground hover:text-foreground"
                >
                  <Pencil size={12} />
                </button>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          {demanda.assignee ? (
            <>
              <Avatar nome={demanda.assignee.nome} url={demanda.assignee.avatar_url} tamanho={22} />
              <span className="text-xs text-foreground/80">{demanda.assignee.nome}</span>
            </>
          ) : (
            <span className="text-xs text-muted-foreground">Sem responsável</span>
          )}
        </div>

        <StatusBadge label={prioridade.label} color={prioridade.color} tamanho="sm" />

        <div className="flex flex-col">
          <Data rotulo="Revisão" valor={demanda.data_revisao} vermelho={vencida(demanda.data_revisao)} />
          <Data rotulo="Cliente" valor={demanda.data_cliente} vermelho={vencida(demanda.data_cliente)} />
        </div>

        <StatusBadge label={status.label} color={status.color} tamanho="sm" />

        <div className="flex flex-wrap items-center gap-1.5">
          {proximasAcoes(demanda.status, papel).map((a, i) => (
            <Button
              key={a.rotulo}
              type="button"
              size="sm"
              variant={i === 0 ? "default" : "outline"}
              disabled={mudar.isPending}
              onClick={() => agir(a)}
            >
              {a.rotulo}
            </Button>
          ))}
        </div>
      </div>

      {devolvendo && (
        <form onSubmit={devolver} className="mt-3 flex flex-wrap items-center gap-2 border-t border-border pt-3">
          <Input
            autoFocus
            required
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
            placeholder="Motivo da devolução (obrigatório)"
            aria-label="Motivo da devolução"
            className="h-8 flex-1 text-xs"
          />
          <Button type="submit" size="sm" disabled={!motivo.trim() || mudar.isPending}>
            Devolver
          </Button>
          <Button type="button" size="sm" variant="ghost" onClick={() => setDevolvendo(false)}>
            Cancelar
          </Button>
        </form>
      )}

      {podeObs && (
        <ObservacaoModal aberto={editandoObs} onFechar={() => setEditandoObs(false)} demanda={demanda} />
      )}
    </div>
  );
}
