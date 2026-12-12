import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ImageUploader } from "@/components/portal/ImageUploader";
import { supabase } from "@/integrations/supabase/client";

export function UpdateComposer({ projectId, userId }: { projectId: string; userId: string }) {
  const qc = useQueryClient();
  const [texto, setTexto] = useState("");
  const [imagens, setImagens] = useState<string[]>([]);
  const [erro, setErro] = useState<string | null>(null);

  const publicar = useMutation({
    mutationFn: async () => {
      const t = texto.trim() || null;
      if (!t && imagens.length === 0) throw new Error("Escreva algo ou anexe imagens.");
      const { error } = await supabase
        .from("project_updates")
        .insert({ project_id: projectId, autor_id: userId, texto: t, imagens });
      if (error) throw error;
    },
    onSuccess: () => {
      setTexto("");
      setImagens([]);
      qc.invalidateQueries({ queryKey: ["atualizacoes", projectId] });
      toast.success("Atualização publicada.");
    },
    onError: (e: Error) => {
      setErro(e.message);
      toast.error(`Não foi possível publicar: ${e.message}`);
    },
  });

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    setErro(null);
    publicar.mutate();
  };

  return (
    <form onSubmit={enviar} className="rounded-xl border border-border bg-card p-4">
      <Textarea
        rows={2}
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        placeholder="Escreva uma atualização do projeto…"
        className="resize-none"
      />
      <div className="mt-3">
        <ImageUploader value={imagens} onChange={setImagens} />
      </div>
      <div className="mt-3 flex items-center justify-between">
        {erro ? (
          <span role="alert" className="text-xs text-destructive">
            {erro}
          </span>
        ) : (
          <span />
        )}
        <Button type="submit" disabled={publicar.isPending}>
          <Send size={15} /> {publicar.isPending ? "Publicando…" : "Publicar"}
        </Button>
      </div>
    </form>
  );
}
