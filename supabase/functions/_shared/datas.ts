import { ErroHttp } from "./contexto.ts";

/** Garante yyyy-mm-dd (também protege as consultas montadas como texto). */
export function exigirData(valor: unknown, nome: string): string {
  const s = String(valor ?? "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s) || Number.isNaN(Date.parse(s)))
    throw new ErroHttp(400, `Data inválida: ${nome}.`);
  return s;
}

export { proximoDia } from "./dias.ts";
