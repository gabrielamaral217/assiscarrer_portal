// Aritmética de datas pura (sem dependências), para testar sem as variáveis do Supabase.

/** Dia seguinte (yyyy-mm-dd), em calendário UTC puro, sem fuso. */
export function proximoDia(d: string): string {
  const t = new Date(`${d}T00:00:00Z`);
  t.setUTCDate(t.getUTCDate() + 1);
  return t.toISOString().slice(0, 10);
}
