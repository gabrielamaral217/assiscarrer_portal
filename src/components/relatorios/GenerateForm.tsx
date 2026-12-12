import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { FileBarChart } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { gerarRelatorio } from "@/lib/analytics";

export function GenerateForm() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [erro, setErro] = useState<string | null>(null);

  const gerar = useMutation({
    mutationFn: async (fd: FormData) => {
      const inicio = String(fd.get("periodo_inicio") ?? "");
      const fim = String(fd.get("periodo_fim") ?? "");
      if (!inicio || !fim) throw new Error("Informe o período.");
      if (inicio > fim) throw new Error("A data inicial deve ser anterior à final.");
      const titulo = String(fd.get("titulo") ?? "").trim();
      return gerarRelatorio({ ...(titulo ? { titulo } : {}), periodo_inicio: inicio, periodo_fim: fim });
    },
    onSuccess: ({ id }) => {
      qc.invalidateQueries({ queryKey: ["relatorios"] });
      toast.success("Relatório gerado.");
      navigate({ to: "/relatorios/$id", params: { id } });
    },
    onError: (e: Error) => {
      setErro(e.message);
      toast.error(`Não foi possível gerar o relatório: ${e.message}`);
    },
  });

  const enviar = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErro(null);
    gerar.mutate(new FormData(e.currentTarget));
  };

  return (
    <form onSubmit={enviar} className="rounded-xl border border-border bg-card p-6">
      <div className="mb-4 flex items-center gap-2">
        <FileBarChart size={18} className="text-brand-terracota" />
        <h2 className="text-sm font-semibold text-foreground">Gerar relatório</h2>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-1 lg:col-span-2">
          <Label htmlFor="rel-titulo">Título</Label>
          <Input id="rel-titulo" name="titulo" placeholder="Opcional" />
        </div>
        <div className="space-y-1">
          <Label htmlFor="rel-inicio">De</Label>
          <Input id="rel-inicio" name="periodo_inicio" type="date" required />
        </div>
        <div className="space-y-1">
          <Label htmlFor="rel-fim">Até</Label>
          <Input id="rel-fim" name="periodo_fim" type="date" required />
        </div>
      </div>
      <div className="mt-4 flex items-center gap-3">
        <Button type="submit" disabled={gerar.isPending}>
          {gerar.isPending ? "Gerando…" : "Gerar relatório"}
        </Button>
        {erro && <span className="text-xs text-destructive">{erro}</span>}
      </div>
    </form>
  );
}
