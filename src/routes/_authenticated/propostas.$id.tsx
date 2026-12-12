import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { Carregando } from "@/components/portal/Carregando";
import { PrintButton } from "@/components/portal/PrintButton";
import { supabase } from "@/integrations/supabase/client";
import { exigirModulo } from "@/lib/guarda";
import type { ConteudoProposta } from "@/lib/constants";
import { formatBRL, formatDate } from "@/lib/utils";
import type { Proposal } from "@/lib/types/database";

export const Route = createFileRoute("/_authenticated/propostas/$id")({
  beforeLoad: exigirModulo("propostas"),
  component: DocumentoProposta,
});

function Voltar() {
  return (
    <Link to="/propostas" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
      <ArrowLeft size={15} /> Voltar
    </Link>
  );
}

function DocumentoProposta() {
  const { id } = Route.useParams();
  const { data, isPending, error } = useQuery({
    queryKey: ["proposta", id],
    queryFn: async (): Promise<Proposal | null> => {
      const { data, error } = await supabase.from("proposals").select("*").eq("id", id).maybeSingle();
      // id que não é uuid também significa "não existe"
      if (error && error.code !== "22P02") throw error;
      return error ? null : data;
    },
  });

  if (isPending) return <Carregando />;
  if (error) {
    return (
      <div className="p-8">
        <p className="text-sm text-destructive">Não foi possível carregar a proposta: {error.message}</p>
      </div>
    );
  }
  if (!data) {
    return (
      <div className="mx-auto max-w-3xl p-8">
        <h1 className="font-serif text-2xl text-foreground">Proposta não encontrada</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Ela pode ter sido excluída ou o endereço está incorreto.
        </p>
        <div className="mt-4">
          <Voltar />
        </div>
      </div>
    );
  }

  const p = data;
  const c: ConteudoProposta =
    p.conteudo && typeof p.conteudo === "object" && !Array.isArray(p.conteudo)
      ? (p.conteudo as ConteudoProposta)
      : {};
  const h3 = "mb-2 text-sm font-semibold uppercase tracking-wide text-brand-terracota";

  return (
    <div className="min-h-full py-6">
      <div className="no-print mx-auto mb-4 flex max-w-3xl items-center justify-between px-4">
        <Voltar />
        <PrintButton />
      </div>

      <article className="print-doc mx-auto max-w-3xl rounded-xl border border-border bg-white p-12 shadow-sm">
        <header className="mb-10 flex items-start justify-between border-b border-border pb-6">
          <div>
            <h1 className="font-serif text-3xl text-foreground">Assis Carrer</h1>
            <p className="mt-1 text-xs tracking-wide text-muted-foreground">
              ARQUITETURA · SÃO JOSÉ DOS CAMPOS
            </p>
          </div>
          <div className="text-right text-xs text-muted-foreground">
            <p>Proposta comercial</p>
            <p>{formatDate(p.created_at)}</p>
          </div>
        </header>

        <h2 className="font-serif text-2xl text-foreground">{p.titulo}</h2>
        {c.cliente && (
          <p className="mt-1 text-sm text-foreground/80">
            Preparada para <strong>{c.cliente}</strong>
          </p>
        )}

        {c.escopo && (
          <section className="mt-8">
            <h3 className={h3}>Escopo do projeto</h3>
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground/80">{c.escopo}</p>
          </section>
        )}

        <section className="mt-8 grid grid-cols-2 gap-6">
          <div>
            <h3 className={h3.replace("mb-2", "mb-1")}>Investimento</h3>
            <p className="font-serif text-2xl text-foreground">{formatBRL(p.valor)}</p>
          </div>
          {c.prazo && (
            <div>
              <h3 className={h3.replace("mb-2", "mb-1")}>Prazo</h3>
              <p className="text-sm text-foreground/80">{c.prazo}</p>
            </div>
          )}
        </section>

        {c.condicoes && (
          <section className="mt-8">
            <h3 className={h3}>Condições comerciais</h3>
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground/80">{c.condicoes}</p>
          </section>
        )}

        <footer className="mt-16 border-t border-border pt-6 text-center text-xs text-muted-foreground">
          Assis Carrer Arquitetura · www.assiscarrer-arquitetura.com
        </footer>
      </article>
    </div>
  );
}
