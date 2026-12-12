import { createFileRoute, Outlet } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { PortalShell } from "@/components/portal/PortalShell";
import { Carregando } from "@/components/portal/Carregando";
import { carregarContexto } from "@/lib/guarda";
import type { Profile } from "@/lib/types/database";

// Sem SSR, quem abre uma URL protegida cai aqui primeiro: o navegador tem o HTML do
// shell mas ainda não sabe se há sessão (`getUser()` é uma ida à rede). Sem uma tela
// no meio apareceria um branco; por isso o pendingComponent.
function VerificandoSessao() {
  return <Carregando tamanho="tela" texto="Verificando seu acesso…" />;
}

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: () =>
    carregarContexto({
      getUser: () => supabase.auth.getUser(),
      signOut: () => supabase.auth.signOut(),
      buscarPerfil: async (id) => {
        const { data, error } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", id)
          .maybeSingle();
        // Falha de rede/RLS não é "desativado": propaga para o errorComponent.
        if (error) throw error;
        return (data as Profile | null) ?? null;
      },
    }),
  pendingComponent: VerificandoSessao,
  // Zero: o shell prerenderizado já traz a tela de espera (rota `ssr: false`); com
  // qualquer atraso o cliente desenharia algo diferente do HTML recebido e o React
  // acusaria erro de hidratação.
  pendingMs: 0,
  component: () => (
    <PortalShell>
      <Outlet />
    </PortalShell>
  ),
});
