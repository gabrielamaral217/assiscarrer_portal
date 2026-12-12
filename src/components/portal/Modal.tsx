import type { ReactNode } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

/** Janela de formulário/detalhe. Fecha com Esc, clique fora ou pelo X. */
export function Modal({
  aberto,
  onFechar,
  titulo,
  largo,
  children,
}: {
  aberto: boolean;
  onFechar: () => void;
  titulo: string;
  largo?: boolean;
  children: ReactNode;
}) {
  return (
    <Dialog open={aberto} onOpenChange={(o) => !o && onFechar()}>
      <DialogContent className={largo ? "sm:max-w-3xl" : "sm:max-w-lg"}>
        <DialogHeader>
          <DialogTitle className="font-serif text-lg font-normal">{titulo}</DialogTitle>
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
}
