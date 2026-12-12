import type { FileRoutesByTo } from "@/routeTree.gen";
import { Link } from "@tanstack/react-router";
import { LogOut } from "lucide-react";
import { canAccess } from "@/lib/acesso";
import { NAV } from "@/lib/constants";
import { ROLE_LABEL } from "@/lib/constants";
import { Avatar } from "@/components/portal/Avatar";
import type { Profile } from "@/lib/types/database";

export function Sidebar({ profile, onSair }: { profile: Profile; onSair: () => void }) {
  const itens = NAV.filter((i) => canAccess(profile.role, i.modulo));

  return (
    <aside className="flex w-60 shrink-0 flex-col border-r border-border bg-sidebar">
      <div className="flex items-center gap-2 px-5 py-5">
        <span className="font-serif text-xl text-foreground">Assis Carrer</span>
      </div>

      <nav className="flex-1 space-y-1 px-3">
        {itens.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              // NAV traz rotas que ainda não existem; o cast fica restrito às rotas
              // já registradas (some quando todas as tasks entrarem).
              to={item.to as keyof FileRoutesByTo}
              activeOptions={{ exact: item.to === "/" }}
              className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-sidebar-foreground transition hover:bg-muted"
              activeProps={{
                className: "bg-sidebar-accent font-semibold text-sidebar-accent-foreground",
              }}
            >
              <Icon size={18} strokeWidth={1.9} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-border p-3">
        <div className="flex items-center gap-3 px-2 py-1.5">
          <Avatar nome={profile.nome} url={profile.avatar_url} tamanho={34} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-foreground">{profile.nome || "—"}</p>
            <p className="text-[11px] text-muted-foreground">{ROLE_LABEL[profile.role]}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onSair}
          className="mt-1 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-sidebar-foreground hover:bg-muted"
        >
          <LogOut size={16} /> Sair
        </button>
      </div>
    </aside>
  );
}
