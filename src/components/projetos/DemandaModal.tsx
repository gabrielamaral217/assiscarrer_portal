import { useEffect, useState, type FormEvent } from "react";
import { Trash2 } from "lucide-react";
import { Modal } from "@/components/portal/Modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  useExcluirDemanda,
  useSalvarDemanda,
  type DemandaCompleta,
  type DemandaPayload,
  type ProjetoOpcao,
} from "@/components/projetos/demandas";
import { PRIORIDADE, PRIORIDADES, STATUS_DEMANDA, TIPO_DEMANDA } from "@/lib/projetos";
import type { DemandaPrioridade, DemandaStatus, DemandaTipo, Profile } from "@/lib/types/database";

const selectCls =
  "h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-60";

/** Criar ou editar demanda. Só o gestor abre. */
export function DemandaModal({
  aberto,
  onFechar,
  demanda,
  projetoFixo,
  projetos,
  equipe,
}: {
  aberto: boolean;
  onFechar: () => void;
  demanda?: DemandaCompleta | null;
  projetoFixo?: string;
  projetos: ProjetoOpcao[];
  equipe: Profile[];
}) {
  const salvar = useSalvarDemanda();
  const excluir = useExcluirDemanda();
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    if (!aberto) setErro(null);
  }, [aberto]);

  // O responsável atual continua na lista mesmo se foi desativado.
  const responsaveis =
    demanda?.assignee && !equipe.some((p) => p.id === demanda.assignee_id)
      ? [...equipe, demanda.assignee]
      : equipe;
  const projetoInicial = demanda?.project_id ?? projetoFixo ?? "";

  const enviar = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErro(null);
    const fd = new FormData(e.currentTarget);
    const txt = (k: string) => String(fd.get(k) ?? "").trim();
    const payload: DemandaPayload = {
      project_id: projetoFixo ?? txt("project_id"),
      tipo: (txt("tipo") || "outro") as DemandaTipo,
      titulo: txt("titulo"),
      descricao: txt("descricao") || null,
      assignee_id: txt("assignee_id"),
      prioridade: (txt("prioridade") || "normal") as DemandaPrioridade,
      data_revisao: txt("data_revisao") || null,
      data_cliente: txt("data_cliente") || null,
    };
    if (demanda) payload.status = (txt("status") || demanda.status) as DemandaStatus;
    const falta = !payload.project_id
      ? "Escolha o projeto."
      : !payload.titulo
        ? "Informe o título da demanda."
        : !payload.assignee_id
          ? "Escolha o responsável."
          : null;
    if (falta) {
      setErro(falta);
      return;
    }
    salvar.mutate(
      { id: demanda?.id, payload },
      { onSuccess: onFechar, onError: (err) => setErro(err.message) },
    );
  };

  const apagar = () => {
    if (!demanda) return;
    if (!confirm(`Excluir a demanda "${demanda.titulo}"?`)) return;
    excluir.mutate(demanda.id, { onSuccess: onFechar });
  };

  return (
    <Modal aberto={aberto} onFechar={onFechar} titulo={demanda ? "Editar demanda" : "Nova demanda"} largo>
      <form onSubmit={enviar} className="space-y-4" key={demanda?.id ?? `nova-${projetoFixo ?? ""}`}>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="project_id">Projeto *</Label>
            <select
              id="project_id"
              name="project_id"
              required
              defaultValue={projetoInicial}
              disabled={!!projetoFixo}
              className={selectCls}
            >
              <option value="">Escolha o projeto</option>
              {projetos.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nome}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="tipo">Tipo</Label>
            <select id="tipo" name="tipo" defaultValue={demanda?.tipo ?? "estudo_3d"} className={selectCls}>
              {Object.entries(TIPO_DEMANDA).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.label}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="titulo">Título *</Label>
          <Input id="titulo" name="titulo" required defaultValue={demanda?.titulo ?? ""} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="descricao">Descrição</Label>
          <Textarea id="descricao" name="descricao" rows={2} defaultValue={demanda?.descricao ?? ""} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="assignee_id">Responsável *</Label>
            <select
              id="assignee_id"
              name="assignee_id"
              required
              defaultValue={demanda?.assignee_id ?? ""}
              className={selectCls}
            >
              <option value="">Escolha quem faz</option>
              {responsaveis.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nome}
                  {p.ativo ? "" : " (desativado)"}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="prioridade">Prioridade</Label>
            <select
              id="prioridade"
              name="prioridade"
              defaultValue={demanda?.prioridade ?? "normal"}
              className={selectCls}
            >
              {PRIORIDADES.map((p) => (
                <option key={p} value={p}>
                  {PRIORIDADE[p].label}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="data_revisao">Data para revisão interna</Label>
            <Input id="data_revisao" name="data_revisao" type="date" defaultValue={demanda?.data_revisao ?? ""} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="data_cliente">Data para o cliente</Label>
            <Input id="data_cliente" name="data_cliente" type="date" defaultValue={demanda?.data_cliente ?? ""} />
          </div>
          {demanda && (
            <div className="space-y-1.5">
              <Label htmlFor="status">Status</Label>
              <select id="status" name="status" defaultValue={demanda.status} className={selectCls}>
                {Object.entries(STATUS_DEMANDA).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {erro && (
          <p role="alert" className="text-xs text-destructive">
            {erro}
          </p>
        )}

        <div className="flex items-center justify-between gap-2 pt-1">
          {demanda ? (
            <Button
              type="button"
              variant="ghost"
              className="text-destructive hover:text-destructive"
              onClick={apagar}
              disabled={excluir.isPending}
            >
              <Trash2 size={14} /> Excluir
            </Button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={onFechar}>
              Cancelar
            </Button>
            <Button type="submit" disabled={salvar.isPending}>
              {salvar.isPending ? "Salvando…" : "Salvar"}
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
