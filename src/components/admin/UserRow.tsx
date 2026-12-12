import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, KeyRound, X } from "lucide-react";
import { toast } from "sonner";
import { Avatar } from "@/components/portal/Avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { ROLE_LABEL } from "@/lib/constants";
import { validarSenha } from "@/lib/senha";
import type { Profile, UserRole } from "@/lib/types/database";

const selectCls =
  "h-8 rounded-md border border-input bg-transparent px-2 text-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50";

export function UserRow({ user, isSelf }: { user: Profile; isSelf: boolean }) {
  const qc = useQueryClient();
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const atualizar = useMutation({
    mutationFn: async (campos: { role?: UserRole; ativo?: boolean }) => {
      const { error } = await supabase.from("profiles").update(campos).eq("id", user.id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-usuarios"] });
      qc.invalidateQueries({ queryKey: ["equipe"] });
      toast.success("Usuário atualizado.");
    },
    onError: (e: Error) => toast.error(`Não foi possível atualizar: ${e.message}`),
  });

  const redefinir = useMutation({
    mutationFn: async (senha: string) => {
      const { error } = await supabase.rpc("admin_set_password", { p_user: user.id, p_senha: senha });
      if (error) throw error;
    },
    onError: (e: Error) => setErro(e.message),
  });

  const fechar = () => {
    setMostrarSenha(false);
    setErro(null);
  };

  const enviarSenha = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErro(null);
    const form = e.currentTarget;
    const senha = String(new FormData(form).get("senha") ?? "");
    const erroSenha = validarSenha(senha);
    if (erroSenha) return setErro(erroSenha);
    redefinir.mutate(senha, {
      onSuccess: () => {
        form.reset();
        fechar();
        toast.success("Senha redefinida.");
      },
    });
  };

  return (
    <tr className="border-t border-border">
      <td className="py-3 pl-4">
        <div className="flex items-center gap-3">
          <Avatar nome={user.nome} url={user.avatar_url} tamanho={34} />
          <div>
            <p className="font-medium text-foreground">
              {user.nome || "—"}
              {isSelf && <span className="ml-2 text-[11px] text-muted-foreground">(você)</span>}
            </p>
            <p className="text-xs text-muted-foreground">{user.email}</p>
          </div>
        </div>
      </td>

      <td className="py-3">
        <select
          aria-label={`Papel de ${user.nome ?? user.email}`}
          value={user.role}
          disabled={isSelf || atualizar.isPending}
          title={isSelf ? "Você não pode alterar o seu próprio papel" : undefined}
          onChange={(e) => atualizar.mutate({ role: e.target.value as UserRole })}
          className={selectCls}
        >
          {(Object.keys(ROLE_LABEL) as UserRole[]).map((r) => (
            <option key={r} value={r}>
              {ROLE_LABEL[r]}
            </option>
          ))}
        </select>
      </td>

      <td className="py-3">
        <button
          type="button"
          disabled={isSelf || atualizar.isPending}
          title={isSelf ? "Você não pode desativar o seu próprio acesso" : undefined}
          onClick={() => atualizar.mutate({ ativo: !user.ativo })}
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium disabled:cursor-not-allowed disabled:opacity-50 ${
            user.ativo ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"
          }`}
        >
          {user.ativo ? <Check size={12} /> : <X size={12} />}
          {user.ativo ? "Ativo" : "Inativo"}
        </button>
      </td>

      <td className="py-3 pr-4 text-right">
        {!mostrarSenha ? (
          <Button size="sm" variant="outline" onClick={() => setMostrarSenha(true)}>
            <KeyRound size={13} /> Redefinir senha
          </Button>
        ) : (
          <form onSubmit={enviarSenha} className="flex flex-wrap items-center justify-end gap-2">
            <Input
              name="senha"
              type="password"
              autoComplete="new-password"
              placeholder="Nova senha"
              aria-label="Nova senha"
              className="h-8 w-36 text-xs"
              autoFocus
            />
            <Button size="sm" type="submit" disabled={redefinir.isPending}>
              OK
            </Button>
            <Button size="sm" type="button" variant="ghost" onClick={fechar}>
              Cancelar
            </Button>
            {erro && <span className="w-full text-xs text-destructive">{erro}</span>}
          </form>
        )}
      </td>
    </tr>
  );
}
