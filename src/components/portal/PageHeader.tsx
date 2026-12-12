import type { ReactNode } from "react";

export function PageHeader({
  titulo,
  subtitulo,
  acoes,
}: {
  titulo: string;
  subtitulo?: string;
  acoes?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border bg-card px-8 py-5">
      <div>
        <h1 className="font-serif text-2xl text-foreground">{titulo}</h1>
        {subtitulo && <p className="mt-0.5 text-sm text-muted-foreground">{subtitulo}</p>}
      </div>
      {acoes && <div className="flex items-center gap-2">{acoes}</div>}
    </div>
  );
}
