import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { ChevronRight, ExternalLink, FileText, Folder, HardDrive, LogOut } from "lucide-react";
import { toast } from "sonner";
import { Carregando } from "@/components/portal/Carregando";
import { ConnectCard } from "@/components/portal/ConnectCard";
import { PageHeader } from "@/components/portal/PageHeader";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { ErroDrive, idDaPasta, listarDrivesCompartilhados, listarPasta } from "@/lib/googleDrive";
import { exigirModulo } from "@/lib/guarda";
import { useGoogleDrive } from "@/lib/useGoogleDrive";
import { formatDate } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/drive")({
  beforeLoad: exigirModulo("drive"),
  component: Drive,
});

interface Nivel {
  id: string;
  nome: string;
}

const linkDaPasta = (id: string) =>
  id === "root" ? "https://drive.google.com/drive/my-drive" : `https://drive.google.com/drive/folders/${id}`;

function Drive() {
  const { user } = Route.useRouteContext();
  const drive = useGoogleDrive(user.email ?? undefined);
  // trilha vazia = início
  const [trilha, setTrilha] = useState<Nivel[]>([]);
  const atual = trilha.at(-1);

  const projetos = useQuery({
    queryKey: ["projetos-drive"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("projects")
        .select("id, nome, drive_folder_url")
        .not("drive_folder_url", "is", null)
        .order("nome");
      if (error) throw error;
      return data.filter((p) => p.drive_folder_url?.startsWith("https://"));
    },
  });

  const conectar = async () => {
    try {
      await drive.conectar();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível conectar ao Google.");
    }
  };

  const abrirProjeto = (p: { nome: string; drive_folder_url: string | null }) => {
    const id = idDaPasta(p.drive_folder_url);
    if (id && drive.estado === "conectado") setTrilha([{ id, nome: p.nome }]);
    else if (p.drive_folder_url) window.open(p.drive_folder_url, "_blank", "noopener,noreferrer");
  };

  return (
    <>
      <PageHeader titulo="Google Drive" subtitulo="Arquivos dos projetos, com as suas permissões do Google" />
      <div className="space-y-8 p-8">
        {!drive.habilitado ? (
          <p className="rounded-xl border border-border bg-card p-6 text-center text-sm text-muted-foreground">
            O Google Drive ainda não foi habilitado no portal.
          </p>
        ) : drive.estado === "desconectado" ? (
          <ConnectCard
            titulo="Conecte o seu Google Drive"
            descricao="Navegue pelas pastas dos projetos sem sair do portal."
            detalhe="Cada pessoa vê o Drive com as próprias permissões. O portal só lê; nada é alterado."
            acao={
              <Button type="button" onClick={conectar} disabled={drive.conectando}>
                {drive.conectando ? "Abrindo o Google…" : "Conectar meu Google Drive"}
              </Button>
            }
          />
        ) : drive.estado === "precisa_renovar" ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-5">
            <p className="text-sm text-foreground/80">Sua sessão do Google Drive expirou. Um clique e você continua.</p>
            <div className="flex gap-2">
              <Button type="button" onClick={conectar} disabled={drive.conectando}>
                {drive.conectando ? "Abrindo o Google…" : "Continuar no Drive"}
              </Button>
              <Button type="button" variant="ghost" onClick={drive.desconectar}>
                Desconectar
              </Button>
            </div>
          </div>
        ) : null}

        {drive.estado === "conectado" && drive.token && atual ? (
          <Pasta
            token={drive.token}
            trilha={trilha}
            onNavegar={setTrilha}
            onVencido={drive.marcarVencido}
          />
        ) : (
          <>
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
                  {projetos.data.map((p) => {
                    const dentro = drive.estado === "conectado" && idDaPasta(p.drive_folder_url);
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => abrirProjeto(p)}
                        className="flex items-center gap-3 rounded-xl border border-border bg-card p-4 text-left hover:shadow-md"
                      >
                        <Folder size={22} className="text-brand-terracota" />
                        <span className="flex-1 truncate text-sm font-medium text-foreground">{p.nome}</span>
                        {dentro ? (
                          <ChevronRight size={15} className="text-muted-foreground" />
                        ) : (
                          <ExternalLink size={15} className="text-muted-foreground" />
                        )}
                      </button>
                    );
                  })}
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

            {drive.estado === "conectado" && drive.token && (
              <Inicio token={drive.token} onAbrir={(n) => setTrilha([n])} onVencido={drive.marcarVencido} />
            )}
          </>
        )}

        {drive.estado === "conectado" && (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                setTrilha([]);
                drive.desconectar();
              }}
              className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
            >
              <LogOut size={13} /> Desconectar meu Google Drive
            </button>
          </div>
        )}
      </div>
    </>
  );
}

/** "Meu Drive" e drives compartilhados da pessoa. */
function Inicio({
  token,
  onAbrir,
  onVencido,
}: {
  token: string;
  onAbrir: (n: Nivel) => void;
  onVencido: () => void;
}) {
  const drives = useQuery({
    queryKey: ["gdrive-drives", token],
    queryFn: () => listarDrivesCompartilhados(token),
    retry: false,
  });
  useVencido(drives.error, onVencido);

  const cartao = (n: Nivel, icone: React.ReactNode) => (
    <button
      key={n.id}
      type="button"
      onClick={() => onAbrir(n)}
      className="flex items-center gap-3 rounded-xl border border-border bg-card p-4 text-left hover:shadow-md"
    >
      {icone}
      <span className="flex-1 truncate text-sm font-medium text-foreground">{n.nome}</span>
      <ChevronRight size={15} className="text-muted-foreground" />
    </button>
  );

  return (
    <section>
      <h2 className="mb-3 text-sm font-semibold text-foreground">Seu Google Drive</h2>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {cartao({ id: "root", nome: "Meu Drive" }, <HardDrive size={22} className="text-brand-terracota" />)}
        {drives.data?.map((d) => cartao(d, <HardDrive size={22} className="text-muted-foreground" />))}
      </div>
      {drives.error && !(drives.error instanceof ErroDrive && drives.error.status === 401) && (
        <p className="mt-2 text-xs text-muted-foreground">Não foi possível listar os drives compartilhados.</p>
      )}
    </section>
  );
}

/** Conteúdo de uma pasta, com trilha pela própria navegação. */
function Pasta({
  token,
  trilha,
  onNavegar,
  onVencido,
}: {
  token: string;
  trilha: Nivel[];
  onNavegar: (t: Nivel[]) => void;
  onVencido: () => void;
}) {
  const atual = trilha[trilha.length - 1];
  const itens = useQuery({
    queryKey: ["gdrive-pasta", atual.id, token],
    queryFn: () => listarPasta(token, atual.id),
    retry: false,
  });
  useVencido(itens.error, onVencido);

  const semAcesso = itens.error instanceof ErroDrive && [403, 404].includes(itens.error.status);

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <nav aria-label="Trilha de pastas" className="flex flex-wrap items-center gap-1 text-sm">
          <button type="button" onClick={() => onNavegar([])} className="text-brand-terracota hover:underline">
            Início
          </button>
          {trilha.map((n, i) => (
            <span key={`${n.id}-${i}`} className="inline-flex items-center gap-1">
              <ChevronRight size={14} className="text-muted-foreground" />
              {i === trilha.length - 1 ? (
                <span className="font-medium text-foreground">{n.nome}</span>
              ) : (
                <button
                  type="button"
                  onClick={() => onNavegar(trilha.slice(0, i + 1))}
                  className="text-brand-terracota hover:underline"
                >
                  {n.nome}
                </button>
              )}
            </span>
          ))}
        </nav>
        <a
          href={linkDaPasta(atual.id)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
        >
          Abrir no Google Drive <ExternalLink size={13} />
        </a>
      </div>

      {itens.isPending ? (
        <Carregando />
      ) : semAcesso ? (
        <p className="rounded-xl border border-border bg-card p-6 text-center text-sm text-muted-foreground">
          Você não tem acesso a esta pasta no Google Drive.{" "}
          <a href={linkDaPasta(atual.id)} target="_blank" rel="noopener noreferrer" className="text-brand-terracota underline">
            Abrir no Google
          </a>{" "}
          para pedir acesso.
        </p>
      ) : itens.error ? (
        itens.error instanceof ErroDrive && itens.error.status === 401 ? null : (
          <p className="text-sm text-destructive">Não foi possível consultar o Google Drive.</p>
        )
      ) : (
        <div className="divide-y divide-border rounded-xl border border-border bg-card">
          {itens.data.map((f) => {
            const conteudo = (
              <>
                {f.pasta ? (
                  <Folder size={18} className="text-brand-terracota" />
                ) : (
                  <FileText size={18} className="text-muted-foreground" />
                )}
                <span className="flex-1 truncate text-sm text-foreground">{f.nome}</span>
                {f.modificado && <span className="text-xs text-muted-foreground">{formatDate(f.modificado)}</span>}
              </>
            );
            const cls = "flex w-full items-center gap-3 px-5 py-3 text-left hover:bg-surface-2";
            if (f.pasta)
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => onNavegar([...trilha, { id: f.id, nome: f.nome }])}
                  className={cls}
                >
                  {conteudo}
                </button>
              );
            return f.link ? (
              <a key={f.id} href={f.link} target="_blank" rel="noopener noreferrer" className={cls}>
                {conteudo}
              </a>
            ) : (
              <div key={f.id} className={cls}>
                {conteudo}
              </div>
            );
          })}
          {itens.data.length === 0 && (
            <p className="px-5 py-8 text-center text-sm text-muted-foreground">Esta pasta está vazia.</p>
          )}
        </div>
      )}
    </section>
  );
}

/** 401 da API: o token venceu ou foi revogado; a tela volta para "Continuar no Drive". */
function useVencido(erro: unknown, onVencido: () => void) {
  useEffect(() => {
    if (erro instanceof ErroDrive && erro.status === 401) onVencido();
  }, [erro, onVencido]);
}
