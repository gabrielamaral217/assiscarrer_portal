import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { PageHeader } from "@/components/portal/PageHeader";
import { Carregando } from "@/components/portal/Carregando";
import { ChangeOwnPassword } from "@/components/admin/ChangeOwnPassword";
import { ConexaoDrive } from "@/components/admin/ConexaoDrive";
import { CreateUserForm } from "@/components/admin/CreateUserForm";
import { UserRow } from "@/components/admin/UserRow";
import { Card } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { exigirModulo } from "@/lib/guarda";
import type { Profile } from "@/lib/types/database";

export const Route = createFileRoute("/_authenticated/admin")({
  beforeLoad: exigirModulo("admin"),
  component: Admin,
});

function Admin() {
  const { user } = Route.useRouteContext();
  const usuarios = useQuery({
    queryKey: ["admin-usuarios"],
    queryFn: async (): Promise<Profile[]> => {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .order("created_at", { ascending: true });
      if (error) throw error;
      return data;
    },
  });

  return (
    <>
      <PageHeader titulo="Administração" subtitulo="Usuários, papéis, acessos e integrações" />
      <div className="space-y-6 p-8">
        <CreateUserForm />

        <ConexaoDrive />

        <Card className="overflow-hidden">
          <div className="border-b border-border px-6 py-4">
            <h2 className="text-sm font-semibold text-foreground">
              Equipe ({usuarios.data?.length ?? 0})
            </h2>
          </div>
          {usuarios.isPending ? (
            <Carregando />
          ) : usuarios.error ? (
            <p className="p-6 text-sm text-destructive">
              Não foi possível carregar a equipe: {usuarios.error.message}
            </p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-muted-foreground">
                  <th className="py-2 pl-4 font-medium">Usuário</th>
                  <th className="py-2 font-medium">Papel</th>
                  <th className="py-2 font-medium">Status</th>
                  <th className="py-2 pr-4"></th>
                </tr>
              </thead>
              <tbody>
                {usuarios.data.map((u) => (
                  <UserRow key={u.id} user={u} isSelf={u.id === user.id} />
                ))}
              </tbody>
            </table>
          )}
        </Card>

        <ChangeOwnPassword />
      </div>
    </>
  );
}
