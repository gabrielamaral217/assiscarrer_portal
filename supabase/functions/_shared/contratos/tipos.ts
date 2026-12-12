// Uniões mínimas usadas pelos contratos. Só tipo, sem import de runtime
// (lido pelo Deno e pelo front). Espelham os enums do banco.
export type UserRole = "admin" | "marketing" | "arquiteta";
export type LeadStatus = "novo" | "contatado" | "qualificado" | "proposta" | "ganho" | "perdido";
