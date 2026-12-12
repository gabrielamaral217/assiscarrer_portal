import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { ROLE_LABEL } from "@/lib/constants";
import { validarSenha } from "@/lib/senha";
import type { UserRole } from "@/lib/types/database";

const selectCls =
  "h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";

export function CreateUserForm() {
  const qc = useQueryClient();
  const [erro, setErro] = useState<string | null>(null);

  const criar = useMutation({
    mutationFn: async (v: { nome: string; email: string; role: UserRole; senha: string }) => {
      const { error } = await supabase.rpc("admin_create_user", {
        p_email: v.email,
        p_nome: v.nome,
        p_role: v.role,
        p_senha: v.senha,
      });
      if (error) throw error;
    },
    onError: (e: Error) => setErro(e.message),
  });

  const enviar = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErro(null);
    const form = e.currentTarget;
    const fd = new FormData(form);
    const nome = String(fd.get("nome") ?? "").trim();
    const email = String(fd.get("email") ?? "").trim().toLowerCase();
    const role = String(fd.get("role") ?? "arquiteta") as UserRole;
    const senha = String(fd.get("senha") ?? "");
    if (!nome || !email) return setErro("Preencha nome e e-mail.");
    const erroSenha = validarSenha(senha);
    if (erroSenha) return setErro(erroSenha);
    criar.mutate(
      { nome, email, role, senha },
      {
        onSuccess: () => {
          form.reset(); // limpa a senha digitada
          qc.invalidateQueries({ queryKey: ["admin-usuarios"] });
          qc.invalidateQueries({ queryKey: ["equipe"] });
          toast.success(`Usuário ${nome} criado.`);
        },
      },
    );
  };

  return (
    <Card className="p-6">
      <form onSubmit={enviar} className="space-y-4">
        <div className="flex items-center gap-2">
          <UserPlus size={18} className="text-primary" />
          <h2 className="text-sm font-semibold text-foreground">Adicionar membro da equipe</h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1.5">
            <Label htmlFor="novo-nome">Nome</Label>
            <Input id="novo-nome" name="nome" required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="novo-email">E-mail</Label>
            <Input id="novo-email" name="email" type="email" required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="novo-role">Papel</Label>
            <select id="novo-role" name="role" defaultValue="arquiteta" className={selectCls}>
              {(Object.keys(ROLE_LABEL) as UserRole[]).map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABEL[r]}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="novo-senha">Senha provisória</Label>
            <Input id="novo-senha" name="senha" type="password" autoComplete="new-password" required />
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Button type="submit" disabled={criar.isPending}>
            {criar.isPending ? "Criando…" : "Criar usuário"}
          </Button>
          {erro && <span className="text-sm text-destructive">{erro}</span>}
        </div>
      </form>
    </Card>
  );
}
