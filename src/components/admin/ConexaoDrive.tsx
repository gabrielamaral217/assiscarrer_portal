import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { HardDrive } from "lucide-react";
import { toast } from "sonner";
import { SeletorPasta } from "@/components/admin/SeletorPasta";
import { Carregando } from "@/components/portal/Carregando";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { desconectarDrive, iniciarConexao, mensagemRetorno, statusConexao } from "@/lib/drive";
import { ErroRpc } from "@/lib/rpc";
import { formatDate } from "@/lib/utils";

const SEM_APP =
  "Falta configurar o app do Google no Supabase (veja docs/guia-conectar-drive.md).";

/** Cartão de Administração: conecta a conta Google do escritório e escolhe a pasta raiz. */
export function ConexaoDrive() {
  const qc = useQueryClient();
  const [seletor, setSeletor] = useState(false);

  const status = useQuery({ queryKey: ["drive-conexao"], queryFn: statusConexao, retry: false });

  // Volta do Google: mostra o resultado e limpa ?drive=&motivo= da barra.
  useEffect(() => {
    const url = new URL(window.location.href);
    const msg = mensagemRetorno(url.searchParams.get("drive"), url.searchParams.get("motivo"));
    if (!msg) return;
    if (msg.tipo === "sucesso") toast.success(msg.texto);
    else toast.error(msg.texto, { duration: 10000 });
    url.searchParams.delete("drive");
    url.searchParams.delete("motivo");
    window.history.replaceState(window.history.state, "", url.toString());
  }, []);

  const conectar = useMutation({
    mutationFn: () => {
      const voltar = new URL(window.location.href);
      voltar.search = "";
      voltar.hash = "";
      return iniciarConexao({ voltar: voltar.toString() });
    },
    onSuccess: ({ url }) => window.location.assign(url),
    onError: (e: Error) =>
      toast.error(e instanceof ErroRpc && e.status === 412 ? SEM_APP : `Não foi possível conectar: ${e.message}`),
  });

  const desconectar = useMutation({
    mutationFn: desconectarDrive,
    onSuccess: () => toast.success("Google Drive desconectado."),
    onError: (e: Error) => toast.error(`Não foi possível desconectar: ${e.message}`),
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ["drive-conexao"] });
      qc.invalidateQueries({ queryKey: ["drive"] });
    },
  });

  return (
    <Card className="p-6">
      <div className="flex items-start gap-4">
        <div className="rounded-lg bg-brand-areia p-2.5">
          <HardDrive size={20} className="text-brand-terracota" />
        </div>
        <div className="flex-1 space-y-3">
          <div>
            <h2 className="text-sm font-semibold text-foreground">Google Drive</h2>
            <p className="text-xs text-muted-foreground">
              A conta conectada aqui é a que todos usam para ver o Drive no portal (só leitura).
            </p>
          </div>

          {status.isPending ? (
            <Carregando />
          ) : status.error ? (
            <p className="text-sm text-destructive">
              Não foi possível ler a conexão: {status.error.message}
            </p>
          ) : !status.data.conectado ? (
            <div className="space-y-3">
              <p className="text-sm text-foreground/80">
                {status.data.legado
                  ? "Hoje o Drive usa a configuração antiga do Supabase. Conectar aqui passa a valer no lugar dela."
                  : "Nenhuma conta conectada."}
              </p>
              <Button type="button" onClick={() => conectar.mutate()} disabled={conectar.isPending}>
                {conectar.isPending ? "Abrindo o Google…" : "Conectar Google Drive"}
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
                <dt className="text-muted-foreground">Conta</dt>
                <dd className="text-foreground">{status.data.email ?? "—"}</dd>
                <dt className="text-muted-foreground">Conectada em</dt>
                <dd className="text-foreground">{formatDate(status.data.conectadoEm)}</dd>
                <dt className="text-muted-foreground">Pasta raiz</dt>
                <dd className={status.data.pasta ? "text-foreground" : "text-brand-terracota"}>
                  {status.data.pasta?.nome ?? "Nenhuma pasta escolhida"}
                </dd>
              </dl>
              <div className="flex flex-wrap gap-2">
                <Button type="button" onClick={() => setSeletor(true)}>
                  {status.data.pasta ? "Trocar pasta" : "Escolher pasta"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={desconectar.isPending}
                  onClick={() => {
                    if (
                      confirm(
                        "Desconectar o Google Drive? O portal deixa de usar esta conta até alguém conectar de novo.",
                      )
                    )
                      desconectar.mutate();
                  }}
                >
                  Desconectar
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
      <SeletorPasta aberto={seletor} onFechar={() => setSeletor(false)} />
    </Card>
  );
}
