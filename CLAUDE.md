# Portal Assis Carrer — instruções para agentes

Portal interno da **Assis Carrer Arquitetura** (escritório em SJC). Não confundir com o
site de marketing estático em `../site`.

## Stack
- **SPA estática** no GitHub Pages: TanStack Start (modo SPA) + Vite 8, React 19, TypeScript
- **Tailwind v4** + shadcn/ui (new-york); tokens da marca em `src/styles.css`
- **Supabase** — Auth, Postgres (RLS, schema `public`), Storage. Projeto ref `jpthihuwerepwnlsrxxv`
  (desde 12/12/2026; o antigo `ezmhrnbtbwtarvucdton` não existe mais)
- Ícones `lucide-react`, gráficos `recharts`

## Comandos
```bash
npm run dev        # localhost:3123
npm run test       # vitest
npm run typecheck
npm run build      # gera dist/client (_shell.html + assets)
```
Env do front (`.env.local`, só valores públicos): `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`; `VITE_BASE_PATH`
(`/assiscarrer_portal/` no Pages, `/` local).

## Acesso / papéis
- 3 papéis: `admin` (tudo + gestão de usuários), `marketing` (CRM, propostas, analytics,
  relatórios, whatsapp), `arquiteta` (área de trabalho).
- Matriz de acesso em `src/lib/acesso.ts` (`ACCESS_MATRIX` / `canAccess`).
- Guarda no cliente: rota `_authenticated` (`src/lib/guarda.ts`: `carregarContexto`, `exigirModulo`).
- **Admin inicial:** criado pelo painel do Supabase (Authentication → Add user) e promovido
  com `update public.profiles set role = 'admin' where email = '...'`. Os demais usuários
  saem de Administração (rpc `admin_create_user`).

## Banco
- Schema versionado em `supabase/migrations/` — toda mudança de banco entra como migration.
- Tabelas: `profiles, leads, proposals, projects, project_updates, tasks, reports, integrations`.
- RLS ativo em todas. Helpers SQL: `app_role()`, `is_admin()`.
- Trigger `prevent_role_change` impede não-admin mudar papel; libera contexto server-side
  (quando `auth.uid()` é nulo).
- Tipos gerados em `src/lib/types/database.ts` (regenerar após mudança de schema).
- Buckets storage: `project-images`, `avatars` (públicos p/ leitura).

## Estrutura
- `src/routes/_authenticated/*` — área autenticada (PortalShell). `src/routes/login.tsx` — público.
- `src/components/{ui,portal}` — shadcn e moldura. `src/lib` — acesso, guarda, constants, utils, types.

## Integrações
- GA4 Data API + Google Ads API (função `analytics`) e Google Drive (função `drive`) rodam só nas
  Edge Functions. As credenciais Google e `DRIVE_ROOT_FOLDER_ID` são **secrets das Edge Functions**,
  definidos com `supabase secrets set NOME=valor`; nunca vão para `.env.local`, para o front ou o git.
- Secrets usados em `supabase/functions`: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`,
  `GOOGLE_REFRESH_TOKEN`, `GA4_PROPERTY_ID`, `GOOGLE_ADS_DEVELOPER_TOKEN`, `GOOGLE_ADS_CUSTOMER_ID`,
  `GOOGLE_ADS_LOGIN_CUSTOMER_ID`, `DRIVE_ROOT_FOLDER_ID`, `PORTAL_ORIGIN`. (`SUPABASE_URL`,
  `SUPABASE_ANON_KEY` e `SUPABASE_SERVICE_ROLE_KEY` o Supabase injeta sozinho.)
- Sem secret configurado, a integração responde `configurado: false` em vez de falhar.
- WhatsApp: planejado p/ fase futura.

## Convenções
- UI e textos em **pt-BR**. Cores da marca: navy `#1c2d40`, terracota `#a96d3e`, areia `#f5f0eb`.

## Publicação
- Pages (`.github/workflows/pages.yml`) roda em todo push para `main`; Edge Functions
  (`functions.yml`) só quando muda `supabase/functions/**`, `supabase/config.toml` ou o próprio
  workflow (ou manualmente).
- GitHub, variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_PROJECT_REF`
  (opcionais: `PORTAL_BASE_PATH`, `PORTAL_URL`). Secret: `SUPABASE_ACCESS_TOKEN`.
- Secrets das Edge Functions (`PORTAL_ORIGIN`, os do Google, `DRIVE_ROOT_FOLDER_ID`) entram por
  `supabase secrets set`, nunca em arquivos.
- Teste local do build estático: `VITE_BASE_PATH=/assiscarrer_portal/ npm run build`, copiar
  `dist/client/_shell.html` para `index.html` e `404.html`, `node scripts/servir-dist.mjs`.
  No Git Bash o MSYS converte `/assiscarrer_portal/` em caminho do Windows: usar PowerShell
  ou `MSYS_NO_PATHCONV=1`.
- `vite.config.ts` fixa `routesDirectory`/`generatedRouteTree` em caminho absoluto: o plugin resolve
  pelo `process.cwd()` e, subindo de outra pasta, gravava o import do router com caminho da máquina.
  Mesmo assim, antes de commitar confira que a linha é `import type { getRouter } from './router.tsx'`.
