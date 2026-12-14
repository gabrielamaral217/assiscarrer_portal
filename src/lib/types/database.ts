export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      google_conexao: {
        Row: {
          conectado_em: string
          conectado_por: string | null
          email: string | null
          id: string
          pasta_raiz_id: string | null
          pasta_raiz_nome: string | null
          refresh_token: string
        }
        ComputedFields: never
        Insert: {
          conectado_em?: string
          conectado_por?: string | null
          email?: string | null
          id?: string
          pasta_raiz_id?: string | null
          pasta_raiz_nome?: string | null
          refresh_token: string
        }
        Update: {
          conectado_em?: string
          conectado_por?: string | null
          email?: string | null
          id?: string
          pasta_raiz_id?: string | null
          pasta_raiz_nome?: string | null
          refresh_token?: string
        }
        Relationships: [
          {
            foreignKeyName: "google_conexao_conectado_por_fkey"
            columns: ["conectado_por"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      google_conexao_estado: {
        Row: {
          estado: string
          expira_em: string
          user_id: string
          voltar: string
        }
        ComputedFields: never
        Insert: {
          estado: string
          expira_em?: string
          user_id: string
          voltar: string
        }
        Update: {
          estado?: string
          expira_em?: string
          user_id?: string
          voltar?: string
        }
        Relationships: [
          {
            foreignKeyName: "google_conexao_estado_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      integrations: {
        Row: {
          ativo: boolean
          config: NonNullable<Json>
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          config?: NonNullable<Json>
          id: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          config?: NonNullable<Json>
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      leads: {
        Row: {
          created_at: string
          email: string | null
          id: string
          nome: string
          notas: string | null
          origem: string | null
          owner_id: string | null
          status: Database["public"]["Enums"]["lead_status"]
          telefone: string | null
          tipo_projeto: string | null
          updated_at: string
          valor_estimado: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string | null
          id?: string
          nome: string
          notas?: string | null
          origem?: string | null
          owner_id?: string | null
          status?: Database["public"]["Enums"]["lead_status"]
          telefone?: string | null
          tipo_projeto?: string | null
          updated_at?: string
          valor_estimado?: number | null
        }
        Update: {
          created_at?: string
          email?: string | null
          id?: string
          nome?: string
          notas?: string | null
          origem?: string | null
          owner_id?: string | null
          status?: Database["public"]["Enums"]["lead_status"]
          telefone?: string | null
          tipo_projeto?: string | null
          updated_at?: string
          valor_estimado?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "leads_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          ativo: boolean
          avatar_url: string | null
          created_at: string
          email: string | null
          id: string
          nome: string
          role: Database["public"]["Enums"]["user_role"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          avatar_url?: string | null
          created_at?: string
          email?: string | null
          id: string
          nome?: string
          role?: Database["public"]["Enums"]["user_role"]
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          avatar_url?: string | null
          created_at?: string
          email?: string | null
          id?: string
          nome?: string
          role?: Database["public"]["Enums"]["user_role"]
          updated_at?: string
        }
        Relationships: []
      }
      project_updates: {
        Row: {
          autor_id: string | null
          created_at: string
          id: string
          imagens: string[]
          project_id: string
          texto: string | null
        }
        ComputedFields: never
        Insert: {
          autor_id?: string | null
          created_at?: string
          id?: string
          imagens?: string[]
          project_id: string
          texto?: string | null
        }
        Update: {
          autor_id?: string | null
          created_at?: string
          id?: string
          imagens?: string[]
          project_id?: string
          texto?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "project_updates_autor_id_fkey"
            columns: ["autor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_updates_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      projects: {
        Row: {
          caminho_rede: string | null
          capa_url: string | null
          cliente: string | null
          created_at: string
          data_entrega: string | null
          descricao: string | null
          drive_folder_id: string | null
          drive_folder_url: string | null
          etapa: Database["public"]["Enums"]["projeto_etapa"]
          id: string
          lead_id: string | null
          nome: string
          responsavel_id: string | null
          rodada: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          caminho_rede?: string | null
          capa_url?: string | null
          cliente?: string | null
          created_at?: string
          data_entrega?: string | null
          descricao?: string | null
          drive_folder_id?: string | null
          drive_folder_url?: string | null
          etapa?: Database["public"]["Enums"]["projeto_etapa"]
          id?: string
          lead_id?: string | null
          nome: string
          responsavel_id?: string | null
          rodada?: number
          updated_at?: string
        }
        Update: {
          caminho_rede?: string | null
          capa_url?: string | null
          cliente?: string | null
          created_at?: string
          data_entrega?: string | null
          descricao?: string | null
          drive_folder_id?: string | null
          drive_folder_url?: string | null
          etapa?: Database["public"]["Enums"]["projeto_etapa"]
          id?: string
          lead_id?: string | null
          nome?: string
          responsavel_id?: string | null
          rodada?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "projects_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "projects_responsavel_id_fkey"
            columns: ["responsavel_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      proposals: {
        Row: {
          conteudo: Json | null
          created_at: string
          created_by: string | null
          id: string
          lead_id: string | null
          pdf_url: string | null
          status: Database["public"]["Enums"]["proposal_status"]
          titulo: string
          updated_at: string
          valor: number | null
        }
        ComputedFields: never
        Insert: {
          conteudo?: Json | null
          created_at?: string
          created_by?: string | null
          id?: string
          lead_id?: string | null
          pdf_url?: string | null
          status?: Database["public"]["Enums"]["proposal_status"]
          titulo: string
          updated_at?: string
          valor?: number | null
        }
        Update: {
          conteudo?: Json | null
          created_at?: string
          created_by?: string | null
          id?: string
          lead_id?: string | null
          pdf_url?: string | null
          status?: Database["public"]["Enums"]["proposal_status"]
          titulo?: string
          updated_at?: string
          valor?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "proposals_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "proposals_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      reports: {
        Row: {
          created_at: string
          created_by: string | null
          dados: Json | null
          id: string
          periodo_fim: string | null
          periodo_inicio: string | null
          tipo: string
          titulo: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          dados?: Json | null
          id?: string
          periodo_fim?: string | null
          periodo_inicio?: string | null
          tipo?: string
          titulo: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          dados?: Json | null
          id?: string
          periodo_fim?: string | null
          periodo_inicio?: string | null
          tipo?: string
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "reports_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      tasks: {
        Row: {
          assignee_id: string
          concluida_em: string | null
          created_at: string
          data_cliente: string | null
          data_revisao: string | null
          descricao: string | null
          id: string
          observacao: string | null
          ordem: number
          prioridade: Database["public"]["Enums"]["demanda_prioridade"]
          project_id: string
          status: Database["public"]["Enums"]["demanda_status"]
          tipo: Database["public"]["Enums"]["demanda_tipo"]
          titulo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assignee_id: string
          concluida_em?: string | null
          created_at?: string
          data_cliente?: string | null
          data_revisao?: string | null
          descricao?: string | null
          id?: string
          observacao?: string | null
          ordem?: number
          prioridade?: Database["public"]["Enums"]["demanda_prioridade"]
          project_id: string
          status?: Database["public"]["Enums"]["demanda_status"]
          tipo?: Database["public"]["Enums"]["demanda_tipo"]
          titulo: string
          updated_at?: string
        }
        Update: {
          assignee_id?: string
          concluida_em?: string | null
          created_at?: string
          data_cliente?: string | null
          data_revisao?: string | null
          descricao?: string | null
          id?: string
          observacao?: string | null
          ordem?: number
          prioridade?: Database["public"]["Enums"]["demanda_prioridade"]
          project_id?: string
          status?: Database["public"]["Enums"]["demanda_status"]
          tipo?: Database["public"]["Enums"]["demanda_tipo"]
          titulo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tasks_assignee_id_fkey"
            columns: ["assignee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_create_user: {
        Args: {
          p_email: string
          p_nome: string
          p_role: Database["public"]["Enums"]["user_role"]
          p_senha: string
        }
        Returns: string
      }
      admin_set_password: {
        Args: { p_senha: string; p_user: string }
        Returns: undefined
      }
      app_role: {
        Args: Record<PropertyKey, never>
        Returns: Database["public"]["Enums"]["user_role"]
      }
      has_role: {
        Args: { roles: Database["public"]["Enums"]["user_role"][] }
        Returns: boolean
      }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      registrar_ajuste_cliente: { Args: { p_projeto: string }; Returns: number }
    }
    Enums: {
      demanda_prioridade: "urgente" | "alta" | "normal"
      demanda_status: "a_fazer" | "fazendo" | "em_revisao" | "concluida"
      demanda_tipo:
        | "estudo_3d"
        | "render"
        | "apresentacao"
        | "executivo"
        | "ajuste"
        | "outro"
      lead_status:
        | "novo"
        | "contatado"
        | "qualificado"
        | "proposta"
        | "ganho"
        | "perdido"
      projeto_etapa:
        | "medicao_briefing"
        | "estudo_3d"
        | "revisao_interna"
        | "render"
        | "apresentacao"
        | "com_cliente"
        | "executivo"
        | "revisao_executivo"
        | "entregue"
        | "pausado"
      proposal_status: "rascunho" | "enviada" | "aceita" | "recusada"
      user_role: "admin" | "marketing" | "arquiteta"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      demanda_prioridade: ["urgente", "alta", "normal"],
      demanda_status: ["a_fazer", "fazendo", "em_revisao", "concluida"],
      demanda_tipo: [
        "estudo_3d",
        "render",
        "apresentacao",
        "executivo",
        "ajuste",
        "outro",
      ],
      lead_status: [
        "novo",
        "contatado",
        "qualificado",
        "proposta",
        "ganho",
        "perdido",
      ],
      projeto_etapa: [
        "medicao_briefing",
        "estudo_3d",
        "revisao_interna",
        "render",
        "apresentacao",
        "com_cliente",
        "executivo",
        "revisao_executivo",
        "entregue",
        "pausado",
      ],
      proposal_status: ["rascunho", "enviada", "aceita", "recusada"],
      user_role: ["admin", "marketing", "arquiteta"],
    },
  },
} as const


export type UserRole = Enums<"user_role">
export type LeadStatus = Enums<"lead_status">
export type ProposalStatus = Enums<"proposal_status">
export type ProjetoEtapa = Enums<"projeto_etapa">
export type DemandaTipo = Enums<"demanda_tipo">
export type DemandaPrioridade = Enums<"demanda_prioridade">
export type DemandaStatus = Enums<"demanda_status">

export type Profile = Tables<"profiles">
export type Lead = Tables<"leads">
export type Proposal = Tables<"proposals">
export type Project = Tables<"projects">
export type ProjectUpdate = Tables<"project_updates">
export type Task = Tables<"tasks">
export type Report = Tables<"reports">
