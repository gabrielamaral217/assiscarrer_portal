import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Modal } from "@/components/portal/Modal";
import { ImageUploader } from "@/components/portal/ImageUploader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { ETAPAS, ETAPA_INFO } from "@/lib/projetos";
import type { Profile, Project, ProjetoEtapa } from "@/lib/types/database";
import { chavesProjeto } from "@/components/projetos/equipe";

const selectCls =
  "h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";

export function ProjectModal({
  aberto,
  projeto,
  equipe,
  onFechar,
}: {
  aberto: boolean;
  projeto: Project | null;
  equipe: Profile[];
  onFechar: () => void;
}) {
  const qc = useQueryClient();
  const [erro, setErro] = useState<string | null>(null);
  const [capa, setCapa] = useState<string[]>([]);

  // Ao abrir (ou trocar de projeto) a capa volta ao valor salvo; ao fechar o erro some.
  useEffect(() => {
    setCapa(projeto?.capa_url ? [projeto.capa_url] : []);
    if (!aberto) setErro(null);
  }, [projeto, aberto]);

  const salvar = useMutation({
    mutationFn: async (fd: FormData) => {
      const txt = (k: string) => String(fd.get(k) ?? "").trim();
      const payload = {
        nome: txt("nome"),
        cliente: txt("cliente") || null,
        descricao: txt("descricao") || null,
        etapa: (txt("etapa") || "medicao_briefing") as ProjetoEtapa,
        responsavel_id: txt("responsavel_id") || null,
        data_entrega: txt("data_entrega") || null,
        drive_folder_url: txt("drive_folder_url") || null,
        caminho_rede: txt("caminho_rede") || null,
        capa_url: capa[0] ?? null,
      };
      if (!payload.nome) throw new Error("Informe o nome do projeto.");
      if (payload.drive_folder_url && !payload.drive_folder_url.startsWith("https://"))
        throw new Error("O link da pasta do Drive deve começar com https://.");
      const { error } = projeto
        ? await supabase.from("projects").update(payload).eq("id", projeto.id)
        : await supabase.from("projects").insert(payload);
      if (error) throw error;
    },
    onSuccess: () => {
      for (const queryKey of chavesProjeto(projeto?.id)) qc.invalidateQueries({ queryKey });
      toast.success(projeto ? "Projeto atualizado." : "Projeto criado.");
      onFechar();
    },
    onError: (e: Error) => {
      setErro(e.message);
      toast.error(`Não foi possível salvar o projeto: ${e.message}`);
    },
  });

  const enviar = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErro(null);
    salvar.mutate(new FormData(e.currentTarget));
  };

  return (
    <Modal aberto={aberto} onFechar={onFechar} titulo={projeto ? "Editar projeto" : "Novo projeto"} largo>
      <form onSubmit={enviar} className="space-y-4" key={projeto?.id ?? "novo"}>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="nome">Nome do projeto *</Label>
            <Input id="nome" name="nome" required defaultValue={projeto?.nome ?? ""} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cliente">Cliente</Label>
            <Input id="cliente" name="cliente" defaultValue={projeto?.cliente ?? ""} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="etapa">Etapa</Label>
            <select id="etapa" name="etapa" defaultValue={projeto?.etapa ?? "medicao_briefing"} className={selectCls}>
              {ETAPAS.map((e) => (
                <option key={e} value={e}>
                  {ETAPA_INFO[e].label}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="responsavel_id">Responsável</Label>
            <select
              id="responsavel_id"
              name="responsavel_id"
              defaultValue={projeto?.responsavel_id ?? ""}
              className={selectCls}
            >
              <option value="">Sem responsável</option>
              {equipe.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nome}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="data_entrega">Data de entrega</Label>
            <Input id="data_entrega" name="data_entrega" type="date" defaultValue={projeto?.data_entrega ?? ""} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="drive_folder_url">Pasta no Google Drive (link)</Label>
            <Input
              id="drive_folder_url"
              name="drive_folder_url"
              placeholder="https://drive.google.com/…"
              defaultValue={projeto?.drive_folder_url ?? ""}
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="caminho_rede">Caminho na rede</Label>
            <Input
              id="caminho_rede"
              name="caminho_rede"
              placeholder="\\servidor\projetos\…"
              defaultValue={projeto?.caminho_rede ?? ""}
            />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="descricao">Descrição</Label>
          <Textarea id="descricao" name="descricao" rows={2} defaultValue={projeto?.descricao ?? ""} />
        </div>
        <div className="space-y-1.5">
          <Label>Capa</Label>
          <ImageUploader value={capa} onChange={setCapa} multiple={false} rotulo="Capa" />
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
