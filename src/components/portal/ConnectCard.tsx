import { PlugZap } from "lucide-react";

/** Cartão de integração não ligada (ou com erro). Sem nomes de secrets na tela. */
export function ConnectCard({
  titulo,
  descricao,
  detalhe,
}: {
  titulo: string;
  descricao: string;
  detalhe?: string;
}) {
  return (
    <div className="rounded-xl border border-dashed border-border bg-card p-8 text-center">
      <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-full bg-surface-2">
        <PlugZap size={22} className="text-brand-terracota" />
      </div>
      <h3 className="font-serif text-lg text-foreground">{titulo}</h3>
      <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">{descricao}</p>
      {detalhe && <p className="mx-auto mt-2 max-w-md text-xs text-muted-foreground">{detalhe}</p>}
    </div>
  );
}

export const textoNaoConectado =
  "Esta integração ainda não está conectada. O administrador a configura no Supabase.";
