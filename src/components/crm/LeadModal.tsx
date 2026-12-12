import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Modal } from "@/components/portal/Modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { LEAD_PIPELINE, LEAD_STATUS } from "@/lib/constants";
import type { Lead, LeadStatus } from "@/lib/types/database";

const selectCls =
  "h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";

/** "1.234,56" -> 1234.56; vazio ou inválido -> null. */
export function numeroBR(v: string): number | null {
  const s = v.replace(/[^\d,.-]/g, "").replace(/\./g, "").replace(",", ".");
  const n = parseFloat(s);
  return Number.isNaN(n) ? null : n;
}

export function LeadModal({
  aberto,
  lead,
  userId,
  onFechar,
}: {
  aberto: boolean;
  lead: Lead | null;
  userId: string;
  onFechar: () => void;
}) {
  const qc = useQueryClient();
  const [erro, setErro] = useState<string | null>(null);

  const salvar = useMutation({
    mutationFn: async (fd: FormData) => {
      const txt = (k: string) => String(fd.get(k) ?? "").trim();
      const payload = {
        nome: txt("nome"),
        email: txt("email") || null,
        telefone: txt("telefone") || null,
        origem: txt("origem") || null,
        tipo_projeto: txt("tipo_projeto") || null,
        status: (txt("status") || "novo") as LeadStatus,
        valor_estimado: numeroBR(txt("valor_estimado")),
        notas: txt("notas") || null,
      };
      if (!payload.nome) throw new Error("Informe o nome do lead.");
      const { error } = lead
        ? await supabase.from("leads").update(payload).eq("id", lead.id)
        : await supabase.from("leads").insert({ ...payload, owner_id: userId });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["leads"] });
      toast.success(lead ? "Lead atualizado." : "Lead criado.");
      onFechar();
    },
    onError: (e: Error) => {
      setErro(e.message);
      toast.error(`Não foi possível salvar o lead: ${e.message}`);
    },
  });

  const enviar = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErro(null);
    salvar.mutate(new FormData(e.currentTarget));
  };

  return (
    <Modal aberto={aberto} onFechar={onFechar} titulo={lead ? "Editar lead" : "Novo lead"} largo>
      <form onSubmit={enviar} className="space-y-4" key={lead?.id ?? "novo"}>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="nome">Nome *</Label>
            <Input id="nome" name="nome" required defaultValue={lead?.nome ?? ""} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="status">Status</Label>
            <select id="status" name="status" defaultValue={lead?.status ?? "novo"} className={selectCls}>
              {LEAD_PIPELINE.map((s) => (
                <option key={s} value={s}>
                  {LEAD_STATUS[s].label}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="email">E-mail</Label>
            <Input id="email" name="email" type="email" defaultValue={lead?.email ?? ""} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="telefone">Telefone</Label>
            <Input id="telefone" name="telefone" defaultValue={lead?.telefone ?? ""} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="origem">Origem</Label>
            <Input
              id="origem"
              name="origem"
              list="origens"
              placeholder="Google Ads, Instagram…"
              defaultValue={lead?.origem ?? ""}
            />
            <datalist id="origens">
              {["Google Ads", "Instagram", "Indicação", "Site", "WhatsApp"].map((o) => (
                <option key={o} value={o} />
              ))}
            </datalist>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="tipo_projeto">Tipo de projeto</Label>
            <Input
              id="tipo_projeto"
              name="tipo_projeto"
              list="tipos"
              placeholder="Residencial, comercial…"
              defaultValue={lead?.tipo_projeto ?? ""}
            />
            <datalist id="tipos">
              {["Residencial", "Comercial", "Apartamento", "Reforma"].map((o) => (
                <option key={o} value={o} />
              ))}
            </datalist>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="valor_estimado">Valor estimado (R$)</Label>
            <Input
              id="valor_estimado"
              name="valor_estimado"
              inputMode="decimal"
              defaultValue={lead?.valor_estimado ?? ""}
            />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="notas">Notas</Label>
          <Textarea id="notas" name="notas" rows={3} defaultValue={lead?.notas ?? ""} />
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
