import { Fragment } from "react";
import { StatusBadge } from "@/components/portal/StatusBadge";
import { ETAPAS, ETAPA_INFO } from "@/lib/projetos";
import { cn } from "@/lib/utils";
import type { ProjetoEtapa } from "@/lib/types/database";

/** As nove etapas do ciclo em linha; a atual em terracota, as anteriores em navy. Pausado vira selo. */
export function TrilhaEtapas({ etapa }: { etapa: ProjetoEtapa }) {
  const ciclo: ProjetoEtapa[] = ETAPAS.filter((e) => e !== "pausado");
  const atual = ciclo.indexOf(etapa);

  return (
    <div className="flex flex-wrap items-center gap-3">
      <ol className="flex flex-wrap items-center gap-1" aria-label="Etapas do projeto">
        {ciclo.map((e, i) => {
          const passada = atual >= 0 && i < atual;
          const corrente = i === atual;
          return (
            <Fragment key={e}>
              {i > 0 && (
                <li aria-hidden className={cn("h-px w-3", passada || corrente ? "bg-[#1c2d40]" : "bg-border")} />
              )}
              <li
                aria-current={corrente ? "step" : undefined}
                className={cn(
                  "rounded-full border px-2.5 py-1 text-[11px] font-medium whitespace-nowrap",
                  corrente && "border-[#a96d3e] bg-[#a96d3e] text-white",
                  passada && "border-[#1c2d40] bg-[#1c2d40] text-white",
                  !corrente && !passada && "border-border bg-card text-muted-foreground",
                )}
              >
                {ETAPA_INFO[e].label}
              </li>
            </Fragment>
          );
        })}
      </ol>
      {etapa === "pausado" && (
        <StatusBadge label={ETAPA_INFO.pausado.label} color={ETAPA_INFO.pausado.color} tamanho="sm" />
      )}
    </div>
  );
}
