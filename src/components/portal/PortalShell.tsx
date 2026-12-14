import type { ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate, useRouteContext } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { Sidebar } from "@/components/portal/Sidebar";
import { limparAcesso } from "@/lib/googleAuth";

/** Moldura do portal: menu à esquerda, conteúdo à direita. Vive na rota `_authenticated`. */
export function PortalShell({ children }: { children: ReactNode }) {
  const { profile } = useRouteContext({ from: "/_authenticated" });
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  async function sair() {
    await supabase.auth.signOut();
    queryClient.clear();
    limparAcesso(); // token do Google Drive da aba
    await navigate({ to: "/login" });
  }

  return (
    <div className="flex h-screen overflow-hidden print:block print:h-auto print:overflow-visible">
      <Sidebar profile={profile} onSair={sair} />
      <main className="flex-1 overflow-y-auto print:overflow-visible">{children}</main>
    </div>
  );
}
