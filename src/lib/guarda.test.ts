import { describe, expect, it, vi } from "vitest";
import { isRedirect } from "@tanstack/react-router";
import type { User } from "@supabase/supabase-js";
import { carregarContexto, exigirModulo, type AuthPortal } from "@/lib/guarda";
import type { Profile } from "@/lib/types/database";

const usuario = { id: "u1" } as User;
const perfil = (p: Partial<Profile>) => ({ id: "u1", role: "admin", ativo: true, ...p }) as Profile;

function auth(over: Partial<AuthPortal>): AuthPortal {
  return {
    getUser: async () => ({ data: { user: usuario }, error: null }),
    signOut: vi.fn(async () => undefined),
    buscarPerfil: async () => perfil({}),
    ...over,
  };
}

async function capturar(fn: () => unknown): Promise<unknown> {
  try {
    await fn();
  } catch (e) {
    return e;
  }
  return undefined;
}

describe("carregarContexto", () => {
  it("sem sessão redireciona para /login", async () => {
    const e = await capturar(() =>
      carregarContexto(auth({ getUser: async () => ({ data: { user: null }, error: null }) })),
    );
    expect(isRedirect(e)).toBe(true);
    expect((e as { options: { to: string } }).options.to).toBe("/login");
  });

  it("usuário inativo: encerra a sessão e vai para /login?motivo=desativado", async () => {
    const signOut = vi.fn(async () => undefined);
    const e = await capturar(() =>
      carregarContexto(auth({ signOut, buscarPerfil: async () => perfil({ ativo: false }) })),
    );
    expect(signOut).toHaveBeenCalledOnce();
    expect(isRedirect(e)).toBe(true);
    const o = (e as { options: { to: string; search: unknown } }).options;
    expect(o.to).toBe("/login");
    expect(o.search).toEqual({ motivo: "desativado" });
  });

  it("sem perfil também sai desativado", async () => {
    const signOut = vi.fn(async () => undefined);
    const e = await capturar(() => carregarContexto(auth({ signOut, buscarPerfil: async () => null })));
    expect(signOut).toHaveBeenCalledOnce();
    expect(isRedirect(e)).toBe(true);
  });

  it("falha ao buscar o perfil propaga o erro e NÃO encerra a sessão", async () => {
    const signOut = vi.fn(async () => undefined);
    const falha = new Error("rede");
    const e = await capturar(() =>
      carregarContexto(auth({ signOut, buscarPerfil: async () => { throw falha; } })),
    );
    expect(e).toBe(falha);
    expect(signOut).not.toHaveBeenCalled();
  });

  it("usuário ativo entra com user e profile", async () => {
    const ctx = await carregarContexto(auth({}));
    expect(ctx.user.id).toBe("u1");
    expect(ctx.profile.ativo).toBe(true);
  });
});

describe("exigirModulo", () => {
  const ctx = (role: Profile["role"]) => ({ context: { profile: { role } } });

  it("marketing em /admin redireciona para /", async () => {
    const e = await capturar(() => exigirModulo("admin")(ctx("marketing")));
    expect(isRedirect(e)).toBe(true);
    expect((e as { options: { to: string } }).options.to).toBe("/");
  });

  it("arquiteta em /crm redireciona para /", async () => {
    const e = await capturar(() => exigirModulo("crm")(ctx("arquiteta")));
    expect(isRedirect(e)).toBe(true);
  });

  it("papel com acesso passa", async () => {
    expect(await capturar(() => exigirModulo("crm")(ctx("marketing")))).toBeUndefined();
    expect(await capturar(() => exigirModulo("projetos")(ctx("arquiteta")))).toBeUndefined();
  });
});
