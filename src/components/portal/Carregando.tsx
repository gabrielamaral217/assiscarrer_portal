import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

/** Espera com a marca: `tela` ocupa a janela inteira, `bloco` cabe numa área. */
export function Carregando({
  tamanho = "bloco",
  texto = "Carregando…",
}: {
  tamanho?: "tela" | "bloco";
  texto?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "flex flex-col items-center justify-center gap-3 text-muted-foreground",
        tamanho === "tela" ? "min-h-screen bg-background" : "py-16",
      )}
    >
      <Loader2 className="size-6 animate-spin text-primary" />
      <span className="text-sm">{texto}</span>
    </div>
  );
}
