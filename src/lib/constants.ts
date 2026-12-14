import type { Modulo } from "@/lib/acesso";
import type {
  LeadStatus,
  ProposalStatus,
  UserRole,
} from "@/lib/types/database";
import {
  LayoutDashboard,
  Users2,
  FileText,
  BarChart3,
  FileBarChart,
  MessageCircle,
  KanbanSquare,
  ListTodo,
  HardDrive,
  Settings,
  type LucideIcon,
} from "lucide-react";

export const LEAD_STATUS: Record<LeadStatus, { label: string; color: string }> = {
  novo: { label: "Novo", color: "#1971c2" },
  contatado: { label: "Contatado", color: "#0c8599" },
  qualificado: { label: "Qualificado", color: "#6741d9" },
  proposta: { label: "Proposta enviada", color: "#e67700" },
  ganho: { label: "Ganho", color: "#2f9e44" },
  perdido: { label: "Perdido", color: "#e03131" },
};
export const LEAD_PIPELINE: LeadStatus[] = [
  "novo",
  "contatado",
  "qualificado",
  "proposta",
  "ganho",
  "perdido",
];

export const PROPOSAL_STATUS: Record<ProposalStatus, { label: string; color: string }> = {
  rascunho: { label: "Rascunho", color: "#868e96" },
  enviada: { label: "Enviada", color: "#1971c2" },
  aceita: { label: "Aceita", color: "#2f9e44" },
  recusada: { label: "Recusada", color: "#e03131" },
};

/** Formato do JSON `proposals.conteudo` (os campos podem faltar em propostas antigas). */
export type ConteudoProposta = {
  cliente?: string;
  escopo?: string;
  prazo?: string;
  condicoes?: string;
};

export const ROLE_LABEL: Record<UserRole, string> = {
  admin: "Administrador",
  marketing: "Marketing",
  arquiteta: "Arquiteta",
};

export type NavItem = {
  /** Caminho da rota no router (sem o basepath do Pages). */
  to: string;
  label: string;
  icon: LucideIcon;
  modulo: Modulo;
  /** Itens consecutivos do mesmo grupo aparecem sob um título no menu. */
  grupo?: "Comercial" | "Projetos";
  /** Rótulo alternativo por papel (ex.: arquiteta vê "Minha fila"). */
  labelPorPapel?: Partial<Record<UserRole, string>>;
};

export const NAV: NavItem[] = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, modulo: "dashboard" },
  { to: "/crm", label: "CRM / Leads", grupo: "Comercial", icon: Users2, modulo: "crm" },
  { to: "/propostas", label: "Propostas", grupo: "Comercial", icon: FileText, modulo: "propostas" },
  { to: "/analytics", label: "Analytics", grupo: "Comercial", icon: BarChart3, modulo: "analytics" },
  { to: "/relatorios", label: "Relatórios", grupo: "Comercial", icon: FileBarChart, modulo: "relatorios" },
  { to: "/whatsapp", label: "WhatsApp", grupo: "Comercial", icon: MessageCircle, modulo: "whatsapp" },
  {
    to: "/fila",
    label: "Fila de demandas",
    labelPorPapel: { arquiteta: "Minha fila" },
    grupo: "Projetos",
    icon: ListTodo,
    modulo: "fila",
  },
  { to: "/projetos", label: "Projetos", grupo: "Projetos", icon: KanbanSquare, modulo: "projetos" },
  { to: "/drive", label: "Google Drive", icon: HardDrive, modulo: "drive" },
  { to: "/admin", label: "Administração", icon: Settings, modulo: "admin" },
];
