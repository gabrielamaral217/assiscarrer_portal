import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronRight, Folder, HardDrive } from "lucide-react";
import { toast } from "sonner";
import { Carregando } from "@/components/portal/Carregando";
import { Modal } from "@/components/portal/Modal";
import { Button } from "@/components/ui/button";
import { definirRaiz, listarPastas } from "@/lib/drive";

interface Nivel {
  id: string;
  nome: string;
}

/** Navega pelas pastas da conta conectada e grava a escolhida como raiz do portal. */
export function SeletorPasta({ aberto, onFechar }: { aberto: boolean; onFechar: () => void }) {
  const qc = useQueryClient();
  // trilha vazia = nível inicial (Meu Drive + drives compartilhados)
  const [trilha, setTrilha] = useState<Nivel[]>([]);
  const atual = trilha.at(-1);

  const pastas = useQuery({
    queryKey: ["drive-pastas", atual?.id ?? "inicio"],
    queryFn: () => listarPastas(atual ? { folderId: atual.id } : {}),
    enabled: aberto,
    retry: false,
  });

  const usar = useMutation({
    mutationFn: (folderId: string) => definirRaiz({ folderId }),
    onSuccess: ({ pasta }) => {
      toast.success(`Pasta raiz: ${pasta.nome}`);
      qc.invalidateQueries({ queryKey: ["drive-conexao"] });
      qc.invalidateQueries({ queryKey: ["drive"] });
      fechar();
    },
    onError: (e: Error) => toast.error(`Não foi possível gravar a pasta: ${e.message}`),
  });

  function fechar() {
    setTrilha([]);
    onFechar();
  }

  return (
    <Modal aberto={aberto} onFechar={fechar} titulo="Escolher a pasta raiz">
      <div className="space-y-3">
        <nav aria-label="Trilha de pastas" className="flex flex-wrap items-center gap-1 text-sm">
          <button type="button" onClick={() => setTrilha([])} className="text-brand-terracota hover:underline">
            Início
          </button>
          {trilha.map((n, i) => (
            <span key={n.id} className="inline-flex items-center gap-1">
              <ChevronRight size={14} className="text-muted-foreground" />
              <button
                type="button"
                onClick={() => setTrilha(trilha.slice(0, i + 1))}
                className="text-brand-terracota hover:underline"
              >
                {n.nome}
              </button>
            </span>
          ))}
        </nav>

        <div className="max-h-80 overflow-y-auto rounded-lg border border-border">
          {pastas.isPending ? (
            <Carregando />
          ) : pastas.error ? (
            <p className="p-4 text-sm text-destructive">
              Não foi possível listar as pastas: {pastas.error.message}
            </p>
          ) : pastas.data.pastas.length === 0 ? (
            <p className="p-4 text-sm text-muted-foreground">Nenhuma subpasta aqui.</p>
          ) : (
            <ul>
              {pastas.data.pastas.map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => setTrilha([...trilha, { id: p.id, nome: p.nome }])}
                    className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm hover:bg-accent"
                  >
                    {p.drive ? (
                      <HardDrive size={15} className="text-muted-foreground" />
                    ) : (
                      <Folder size={15} className="text-muted-foreground" />
                    )}
                    <span className="flex-1">{p.nome}</span>
                    <ChevronRight size={14} className="text-muted-foreground" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-between gap-3">
          <p className="text-xs text-muted-foreground">
            {atual ? `Selecionada: ${atual.nome}` : "Entre na pasta que reúne os projetos."}
          </p>
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={fechar}>
              Cancelar
            </Button>
            <Button type="button" disabled={!atual || usar.isPending} onClick={() => atual && usar.mutate(atual.id)}>
              {usar.isPending ? "Gravando…" : "Usar esta pasta"}
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
