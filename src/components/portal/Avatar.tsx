import { initials } from "@/lib/utils";

export function Avatar({
  nome,
  url,
  tamanho = 32,
}: {
  nome: string | null;
  url?: string | null;
  tamanho?: number;
}) {
  if (url) {
    return (
      <img
        src={url}
        alt={nome ?? ""}
        width={tamanho}
        height={tamanho}
        className="rounded-full object-cover"
        style={{ width: tamanho, height: tamanho }}
      />
    );
  }
  return (
    <span
      className="inline-flex items-center justify-center rounded-full bg-accent font-semibold text-primary"
      style={{ width: tamanho, height: tamanho, fontSize: tamanho * 0.4 }}
    >
      {initials(nome)}
    </span>
  );
}
