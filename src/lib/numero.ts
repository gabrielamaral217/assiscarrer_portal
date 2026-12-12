/** Número digitado em pt-BR -> number. Vazio ou inválido -> null. */
export function numeroBR(v: string): number | null {
  let s = v.replace(/[^\d,.-]/g, "");
  if (s.includes(",")) {
    s = s.replace(/\./g, "").replace(",", ".");
  } else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) {
    s = s.replace(/\./g, ""); // "1.500", "1.234.567": ponto de milhar
  } // senão o ponto é decimal ("1234.56")
  const n = parseFloat(s);
  return Number.isNaN(n) ? null : n;
}

/** number do banco -> texto do campo de edição em pt-BR ("1500,5"). */
export function valorParaCampo(v: number | null | undefined): string {
  return v == null ? "" : String(v).replace(".", ",");
}
