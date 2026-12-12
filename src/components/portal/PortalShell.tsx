import type { ReactNode } from "react";
import { useNavigate, useRouteContext } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { Sidebar } from "@/components/portal/Sidebar";

/** Moldura do portal: menu à esquerda, conteúdo à direita. Vive na rota `_authenticated`. */
export function PortalShell({ children }: { children: ReactNode }) {
  const { profile } = useRouteContext({ from: "/_authenticated" });
  const navigate = useNavigate();

  async function sair() {
    await supabase.auth.signOut();
    await navigate({ to: "/login" });
  }

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar profile={profile} onSair={sair} />
      <main className="flex-1 overflow-y-auto">{children}</main>
    </div>
  );
}
