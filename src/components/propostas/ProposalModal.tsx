import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Modal } from "@/components/portal/Modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { PROPOSAL_STATUS, type ConteudoProposta } from "@/lib/constants";
import { numeroBR, valorParaCampo } from "@/lib/numero";
import type { Json } from "@/lib/types/database";
import type { Lead, Proposal, ProposalStatus } from "@/lib/types/database";

const selectCls =
  "h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";

function lerConteudo(p: Proposal | null): ConteudoProposta & Record<string, unknown> {
  const c = p?.conteudo;
  return c && typeof c === "object" && !Array.isArray(c) ? (c as ConteudoProposta) : {};
}

export function ProposalModal({
  aberto,
  proposta,
  leads,
  userId,
  onFechar,
}: {
  aberto: boolean;
  proposta: Proposal | null;
  leads: Lead[];
  userId: string;
  onFechar: () => void;
}) {
  const qc = useQueryClient();
  const [erro, setErro] = useState<string | null>(null);

  // Ao abrir ou fechar o modal, o erro anterior some.
  useEffect(() => setErro(null), [aberto, proposta]);
  const c = lerConteudo(proposta);
  const leadsOrdenados = [...leads].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));

  const salvar = useMutation({
    mutationFn: async (fd: FormData) => {
      const txt = (k: string) => String(fd.get(k) ?? "").trim();
      const titulo = txt("titulo");
      if (!titulo) throw new Error("Informe um título.");
      const payload = {
        titulo,
        lead_id: txt("lead_id") || null,
        valor: numeroBR(txt("valor")),
        status: (txt("status") || "rascunho") as ProposalStatus,
        // Preserva chaves que a tela não edita (ex.: itens de propostas antigas).
        conteudo: {
          ...c,
          cliente: txt("cliente"),
          escopo: txt("escopo"),
          prazo: txt("prazo"),
          condicoes: txt("condicoes"),
        } as Json,
      };
      const { error } = proposta
        ? await supabase.from("proposals").update(payload).eq("id", proposta.id)
        : await supabase.from("proposals").insert({ ...payload, created_by: userId });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["propostas"] });
      qc.invalidateQueries({ queryKey: ["proposta"] });
      toast.success(proposta ? "Proposta atualizada." : "Proposta criada.");
      onFechar();
    },
    onError: (e: Error) => {
      setErro(e.message);
      toast.error(`Não foi possível salvar a proposta: ${e.message}`);
    },
  });

  const enviar = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErro(null);
    salvar.mutate(new FormData(e.currentTarget));
  };

  return (
    <Modal aberto={aberto} onFechar={onFechar} titulo={proposta ? "Editar proposta" : "Nova proposta"} largo>
      <form onSubmit={enviar} className="space-y-4" key={proposta?.id ?? "nova"}>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="titulo">Título *</Label>
            <Input id="titulo" name="titulo" required defaultValue={proposta?.titulo ?? ""} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cliente">Cliente</Label>
            <Input id="cliente" name="cliente" defaultValue={c.cliente ?? ""} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="lead_id">Lead relacionado</Label>
            <select id="lead_id" name="lead_id" defaultValue={proposta?.lead_id ?? ""} className={selectCls}>
              <option value="">— nenhum —</option>
              {leadsOrdenados.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.nome}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="status">Status</Label>
            <select id="status" name="status" defaultValue={proposta?.status ?? "rascunho"} className={selectCls}>
              {Object.entries(PROPOSAL_STATUS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.label}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="valor">Valor (R$)</Label>
            <Input id="valor" name="valor" inputMode="decimal" defaultValue={valorParaCampo(proposta?.valor)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="prazo">Prazo de execução</Label>
            <Input id="prazo" name="prazo" placeholder="Ex: 90 dias" defaultValue={c.prazo ?? ""} />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="escopo">Escopo do projeto</Label>
          <Textarea id="escopo" name="escopo" rows={4} defaultValue={c.escopo ?? ""} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="condicoes">Condições comerciais</Label>
          <Textarea id="condicoes" name="condicoes" rows={2} defaultValue={c.condicoes ?? ""} />
        </div>

        {erro && (
          <p role="alert" className="text-xs text-destructive">
            {erro}
          </p>
        )}

        <div className="flex justify-end gap-2 pt-1">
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
