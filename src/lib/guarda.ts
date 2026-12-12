import { redirect } from "@tanstack/react-router";
import type { User } from "@supabase/supabase-js";
import { canAccess, destinoAposLogin, type Modulo } from "@/lib/acesso";
import type { Profile } from "@/lib/types/database";

/** O pedaço do client do Supabase que a guarda usa (facilita testar com fakes). */
export type AuthPortal = {
  getUser: () => Promise<{ data: { user: User | null }; error: unknown }>;
  signOut: () => Promise<unknown>;
  buscarPerfil: (userId: string) => Promise<Profile | null>;
};

export type ContextoAutenticado = { user: User; profile: Profile };

/**
 * Decide se a pessoa entra no portal. Sem sessão vai para /login; com perfil
 * inativo (ou ausente) a sessão é encerrada e o login mostra o aviso. Nunca devolve
 * contexto parcial: ou entra inteira, ou sai por um redirect.
 */
export async function carregarContexto(auth: AuthPortal): Promise<ContextoAutenticado> {
  const { data, error } = await auth.getUser();
  if (error || !data.user) throw redirect({ to: "/login" });

  const profile = await auth.buscarPerfil(data.user.id);
  if (destinoAposLogin(profile) === "desativado" || !profile) {
    await auth.signOut();
    throw redirect({ to: "/login", search: { motivo: "desativado" } });
  }
  return { user: data.user, profile };
}

/** Para o `beforeLoad` das rotas de módulo: papel sem acesso volta ao início. */
export function exigirModulo(modulo: Modulo) {
  return ({ context }: { context: { profile: Pick<Profile, "role"> } }) => {
    if (!canAccess(context.profile.role, modulo)) throw redirect({ to: "/" });
  };
}
