import { useEffect, useState, type FormEvent } from "react";
import { Modal } from "@/components/portal/Modal";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useSalvarObservacao } from "@/components/projetos/demandas";
import type { Task } from "@/lib/types/database";

/** Edita só a observação da demanda (responsável ou gestor). */
export function ObservacaoModal({
  aberto,
  onFechar,
  demanda,
}: {
  aberto: boolean;
  onFechar: () => void;
  demanda: Pick<Task, "id" | "titulo" | "observacao">;
}) {
  const salvar = useSalvarObservacao();
  const [texto, setTexto] = useState(demanda.observacao ?? "");

  useEffect(() => {
    if (aberto) setTexto(demanda.observacao ?? "");
  }, [aberto, demanda.observacao]);

  const enviar = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    salvar.mutate({ id: demanda.id, observacao: texto }, { onSuccess: onFechar });
  };

  return (
    <Modal aberto={aberto} onFechar={onFechar} titulo="Observação">
      <form onSubmit={enviar} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor={`obs-${demanda.id}`}>{demanda.titulo}</Label>
          <Textarea
            id={`obs-${demanda.id}`}
            rows={4}
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder="Ex.: aguardando medida da cozinha"
          />
        </div>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onFechar}>
            Cancelar
          </Button>
          <Button type="submit" disabled={salvar.isPending}>
            {salvar.isPending ? "Salvando…" : "Salvar"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
