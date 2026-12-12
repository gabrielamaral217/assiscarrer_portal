import { useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { validarSenha } from "@/lib/senha";

export function ChangeOwnPassword() {
  const [erro, setErro] = useState<string | null>(null);

  const alterar = useMutation({
    mutationFn: async (senha: string) => {
      const { error } = await supabase.auth.updateUser({ password: senha });
      if (error) throw error;
    },
    onError: (e: Error) => setErro(e.message),
  });

  const enviar = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErro(null);
    const form = e.currentTarget;
    const senha = String(new FormData(form).get("senha") ?? "");
    const erroSenha = validarSenha(senha);
    if (erroSenha) return setErro(erroSenha);
    alterar.mutate(senha, {
      onSuccess: () => {
        form.reset();
        toast.success("Senha alterada com sucesso.");
      },
    });
  };

  return (
    <Card className="p-6">
      <form onSubmit={enviar} className="space-y-4">
        <div className="flex items-center gap-2">
          <ShieldCheck size={18} className="text-primary" />
          <h2 className="text-sm font-semibold text-foreground">Minha senha</h2>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Input
            name="senha"
            type="password"
            autoComplete="new-password"
            required
            placeholder="Nova senha"
            aria-label="Nova senha"
            className="w-56"
          />
          <Button type="submit" variant="outline" disabled={alterar.isPending}>
            {alterar.isPending ? "Salvando…" : "Alterar senha"}
          </Button>
          {erro && <span className="text-sm text-destructive">{erro}</span>}
        </div>
      </form>
    </Card>
  );
}
