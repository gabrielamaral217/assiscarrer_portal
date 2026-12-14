import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ChevronRight, ExternalLink, FileText, Folder } from "lucide-react";
import { Carregando } from "@/components/portal/Carregando";
import { ConnectCard } from "@/components/portal/ConnectCard";
import { PageHeader } from "@/components/portal/PageHeader";
import { supabase } from "@/integrations/supabase/client";
import { listarArquivos } from "@/lib/drive";
import { exigirModulo } from "@/lib/guarda";
import { formatDate } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/drive")({
  beforeLoad: exigirModulo("drive"),
  component: Drive,
});

const PASTA = "application/vnd.google-apps.folder";

function Drive() {
  // undefined = raiz
  const [pastaId, setPastaId] = useState<string | undefined>(undefined);

  const projetos = useQuery({
    queryKey: ["projetos-drive"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("projects")
        .select("id, nome, drive_folder_url")
        .not("drive_folder_url", "is", null)
        .order("nome");
      if (error) throw error;
      return data;
    },
  });

  const arquivos = useQuery({
    queryKey: ["drive", pastaId ?? "raiz"],
    queryFn: () => listarArquivos(pastaId ? { folderId: pastaId } : {}),
    retry: false,
  });

  return (
    <>
      <PageHeader titulo="Google Drive" subtitulo="Arquivos dos projetos em andamento" />
      <div className="space-y-8 p-8">
        <section>
          <h2 className="mb-3 text-sm font-semibold text-foreground">Pastas dos projetos</h2>
          {projetos.isPending ? (
            <Carregando />
          ) : projetos.error ? (
            <p className="text-sm text-destructive">
              Não foi possível carregar os projetos: {projetos.error.message}
            </p>
          ) : projetos.data.length > 0 ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {projetos.data
                .filter((p) => p.drive_folder_url?.startsWith("https://"))
                .map((p) => (
                <a
                  key={p.id}
                  href={p.drive_folder_url ?? undefined}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 rounded-xl border border-border bg-card p-4 hover:shadow-md"
                >
                  <Folder size={22} className="text-brand-terracota" />
                  <span className="flex-1 truncate text-sm font-medium text-foreground">{p.nome}</span>
                  <ExternalLink size={15} className="text-muted-foreground" />
                </a>
              ))}
            </div>
          ) : (
            <p className="rounded-xl border border-border bg-card p-6 text-center text-sm text-muted-foreground">
              Nenhum projeto com pasta do Drive vinculada ainda. Vincule em{" "}
              <Link to="/projetos" className="text-brand-terracota underline">
                Projetos
              </Link>{" "}
              e edite o projeto, no campo “Pasta no Google Drive”.
            </p>
          )}
        </section>

        <section>
          <h2 className="mb-3 text-sm font-semibold text-foreground">Arquivos</h2>
          {arquivos.isPending ? (
            <Carregando />
          ) : arquivos.error ? (
            <div className="space-y-3">
              <p className="text-sm text-destructive">{arquivos.error.message}</p>
              {pastaId && (
                <button
                  type="button"
                  onClick={() => setPastaId(undefined)}
                  className="text-sm text-brand-terracota underline"
                >
                  Voltar ao início
                </button>
              )}
            </div>
          ) : !arquivos.data.configurado ? (
            arquivos.data.motivo === "sem_pasta" ? (
              <p className="rounded-xl border border-border bg-card p-6 text-center text-sm text-muted-foreground">
                O Drive está conectado, falta escolher a pasta raiz em Administração.
              </p>
            ) : (
              <ConnectCard
                titulo="Conecte o Google Drive"
                descricao="Navegue pelos arquivos do Drive direto no portal, sem trocar de aba."
                detalhe="O administrador conecta em Administração."
              />
            )
          ) : (
            <div className="space-y-3">
              <nav aria-label="Trilha de pastas" className="flex flex-wrap items-center gap-1 text-sm">
                {arquivos.data.caminho.map((c, i) => (
                  <span key={c.id} className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      // o primeiro item é a raiz: volta sem folderId
                      onClick={() => setPastaId(i === 0 ? undefined : c.id)}
                      className="text-brand-terracota hover:underline"
                    >
                      {c.nome}
                    </button>
                    <ChevronRight size={14} className="text-muted-foreground" />
                  </span>
                ))}
                <span className="font-medium text-foreground">{arquivos.data.pasta.nome}</span>
              </nav>
              <div className="divide-y divide-border rounded-xl border border-border bg-card">
                {arquivos.data.arquivos.map((f) => {
                  const pasta = f.mimeType === PASTA;
                  const conteudo = (
                    <>
                      {pasta ? (
                        <Folder size={18} className="text-brand-terracota" />
                      ) : (
                        <FileText size={18} className="text-muted-foreground" />
                      )}
                      <span className="flex-1 truncate text-sm text-foreground">{f.nome}</span>
                      {f.modificado && (
                        <span className="text-xs text-muted-foreground">{formatDate(f.modificado)}</span>
                      )}
                    </>
                  );
                  const cls = "flex w-full items-center gap-3 px-5 py-3 text-left hover:bg-surface-2";
                  return pasta ? (
                    <button key={f.id} type="button" onClick={() => setPastaId(f.id)} className={cls}>
                      {conteudo}
                    </button>
                  ) : (
                    f.link ? (
                      <a key={f.id} href={f.link} target="_blank" rel="noopener noreferrer" className={cls}>
                        {conteudo}
                      </a>
                    ) : (
                      <div key={f.id} className={cls}>
                        {conteudo}
                      </div>
                    )
                  );
                })}
                {arquivos.data.arquivos.length === 0 && (
                  <p className="px-5 py-8 text-center text-sm text-muted-foreground">
                    Nenhum arquivo encontrado.
                  </p>
                )}
              </div>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
