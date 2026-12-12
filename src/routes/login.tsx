import { useState, type FormEvent } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { destinoAposLogin } from "@/lib/acesso";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";

export const MSG_DESATIVADO = "Seu acesso está desativado. Fale com o administrador.";

export const Route = createFileRoute("/login")({
  ssr: false,
  validateSearch: (s: Record<string, unknown>): { motivo?: "desativado" } =>
    s.motivo === "desativado" ? { motivo: "desativado" } : {},
  component: Login,
});

function Login() {
  const { motivo } = Route.useSearch();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function entrar(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    setEnviando(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password: senha });
      if (error || !data.user) {
        setErro("E-mail ou senha inválidos.");
        return;
      }
      const { data: profile, error: erroPerfil } = await supabase
        .from("profiles")
        .select("ativo")
        .eq("id", data.user.id)
        .maybeSingle();
      // Falha na consulta não é "desativado": cai no catch ("Não foi possível entrar").
      if (erroPerfil) throw erroPerfil;
      if (destinoAposLogin(profile) === "desativado") {
        await supabase.auth.signOut();
        await navigate({ to: "/login", search: { motivo: "desativado" } });
        return;
      }
      await navigate({ to: "/" });
    } catch {
      setErro("Não foi possível entrar agora. Tente de novo.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-6">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <h1 className="font-serif text-3xl text-foreground">Assis Carrer</h1>
          <p className="mt-1 text-sm text-muted-foreground">Portal interno · Arquitetura</p>
        </div>

        <Card className="p-7 shadow-sm">
          <form onSubmit={entrar} className="space-y-4">
            {motivo === "desativado" && (
              <p
                role="alert"
                className="rounded-lg bg-destructive/10 px-3 py-2 text-xs text-destructive"
              >
                {MSG_DESATIVADO}
              </p>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="email">E-mail</Label>
              <Input
                id="email"
                type="email"
                required
                autoComplete="email"
                placeholder="voce@assiscarrer.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="senha">Senha</Label>
              <Input
                id="senha"
                type="password"
                required
                autoComplete="current-password"
                placeholder="••••••••"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
              />
            </div>

            {erro && (
              <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-xs text-destructive">
                {erro}
              </p>
            )}

            <Button type="submit" className="w-full" disabled={enviando}>
              {enviando ? "Entrando…" : "Entrar"}
            </Button>
          </form>
        </Card>

        <p className="mt-6 text-center text-xs text-muted-foreground">
          Acesso restrito à equipe. Fale com o administrador.
        </p>
      </div>
    </main>
  );
}
