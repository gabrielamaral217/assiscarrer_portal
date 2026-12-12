# Portal no Supabase novo (jpthihuwerepwnlsrxxv) — desenho

Aprovado pelo Gabriel em 12/12/2026.

## Por quê
O projeto Supabase original do portal (`ezmhrnbtbwtarvucdton`) não existe mais e o
schema nunca foi versionado. Os dados eram só de teste. O portal passa a usar o projeto
`jpthihuwerepwnlsrxxv`, com o banco recriado por migration versionada no repo.

## Abordagens consideradas
- **Aproveitar o portal de junho (escolhida):** recriar o schema a partir de
  `src/lib/types/database.ts`, das telas e do CLAUDE.md. Código já pronto.
- Começar do zero no molde do portal da Profix (SPA + Edge Functions): mais trabalho
  sem ganho para o tamanho do escritório.

## O que entra
- Enums `lead_status`, `project_status`, `proposal_status`, `task_status`, `user_role`.
- Tabelas `profiles, leads, proposals, projects, project_updates, tasks, reports,
  integrations`, colunas iguais às dos tipos, com FKs e `updated_at` automático.
- RLS seguindo `ACCESS_MATRIX`:
  - leads, proposals, reports: admin e marketing.
  - projects: todos leem; admin e marketing escrevem.
  - project_updates, tasks: todos os papéis.
  - profiles: todos leem; cada um edita o próprio; admin edita todos. Trigger
    `prevent_role_change` barra não-admin mudando papel/ativo (livre quando `auth.uid()` é nulo).
  - integrations: só admin.
- Funções `app_role()`, `is_admin()`, `admin_create_user()`, `admin_set_password()`
  (as duas últimas exigem admin). Trigger em `auth.users` cria o profile.
- Usuário inativo (`ativo = false`) não passa nas regras.
- Storage: buckets públicos `project-images` e `avatars`; upload por logados.

## Admin
O Gabriel cria o próprio usuário pelo painel (Authentication → Add user) e a migração
só promove para `admin`. Nenhuma senha passa pelo agente.

## Fora do escopo
Publicação do portal (Vercel etc.), credenciais Google, WhatsApp.
