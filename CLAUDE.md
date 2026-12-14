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
node scripts/sql-teste.mjs <arquivos.sql>   # roda SQL em produção dentro de begin…rollback (não grava)
```
O token da Management API vem de `SUPABASE_ACCESS_TOKEN` (variável de ambiente); nunca imprimir.
Testes do banco: `supabase/tests/*.sql` (cada um diz qual migration testa).
Env do front (`.env.local`, só valores públicos): `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`; `VITE_BASE_PATH`
(`/assiscarrer_portal/` no Pages, `/` local).

## Acesso / papéis
- 3 papéis: `admin` (tudo + gestão de usuários), `marketing` (CRM, propostas, analytics,
  relatórios, whatsapp), `arquiteta` ("Projetos e fila": dashboard, projetos, fila, drive).
  "Gestor" = `admin` ou `marketing` (`has_role('{admin,marketing}')` no SQL, `canEditarProjeto(role)` no front).
- Matriz de acesso em `src/lib/acesso.ts` (`ACCESS_MATRIX` / `canAccess`). Os módulos `projetos`
  e `fila` (os três papéis) substituem o antigo `trabalho`.
- Rotas: `/projetos`, `/projetos/$id`, `/fila` (a `/trabalho` não existe mais). O menu é em grupos
  (Comercial, Projetos), montado por `montarMenu` em `src/lib/menu.ts`.
- Guarda no cliente: rota `_authenticated` (`src/lib/guarda.ts`: `carregarContexto`, `exigirModulo`).
- **Admin inicial:** criado pelo painel do Supabase (Authentication → Add user) e promovido
  com `update public.profiles set role = 'admin' where email = '...'`. Os demais usuários
  saem de Administração (rpc `admin_create_user`).

## Banco
- Schema versionado em `supabase/migrations/` — toda mudança de banco entra como migration.
- Tabelas: `profiles, leads, proposals, projects, project_updates, tasks, reports, integrations`.
- `projects`: `etapa` (medicao_briefing … entregue, pausado), `rodada`, `caminho_rede`.
  `tasks` = demandas da fila: tipo, prioridade, `data_revisao`, `data_cliente`, `observacao`,
  `concluida_em` (preenchida pelo trigger, não pelo cliente).
- Trigger `guarda_demanda`: arquiteta só muda `status` e `observacao` da própria demanda
  (`assignee_id = auth.uid()`), só nas transições `a_fazer→fazendo`, `fazendo→em_revisao`,
  `fazendo→a_fazer`, `em_revisao→fazendo`. Gestor faz tudo, inclusive concluir.
- RPC `registrar_ajuste_cliente`: só gestor, só nas etapas com_cliente/executivo/revisao_executivo/entregue;
  volta o projeto para `estudo_3d`, `rodada + 1` e grava em `project_updates`.
- `20261214010000_ajustes_fila.sql`: `tasks.assignee_id` com FK `restrict` (usuário com demandas não se apaga: desativar,
  ou reatribuir antes), `concluida_em` também no insert, `project_updates` só o autor ou o gestor apaga.
- Migration `20261214000000_projetos_e_fila.sql`. Regras puras (fila, próximas ações, ajuste) em `src/lib/projetos.ts`.
- RLS ativo em todas. Helpers SQL: `app_role()`, `is_admin()`.
- Trigger `prevent_role_change` impede não-admin mudar papel; libera contexto server-side
  (quando `auth.uid()` é nulo).
- Tipos gerados em `src/lib/types/database.ts` (regenerar após mudança de schema: GET da Management API
  `/types/typescript?included_schemas=public`; manter o bloco de aliases no fim do arquivo).
- Buckets storage: `project-images`, `avatars` (públicos p/ leitura).

## Estrutura
- `src/routes/_authenticated/*` — área autenticada (PortalShell). `src/routes/login.tsx` — público.
- `src/components/{ui,portal}` — shadcn e moldura. `src/lib` — acesso, guarda, constants, utils, types.

## Integrações
- GA4 Data API + Google Ads API (função `analytics`) rodam só na Edge Function. As credenciais
  Google são **secrets das Edge Functions** (`supabase secrets set NOME=valor`); nunca vão para
  `.env.local`, para o front ou o git: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`,
  `GOOGLE_REFRESH_TOKEN`, `GA4_PROPERTY_ID`, `GOOGLE_ADS_DEVELOPER_TOKEN`, `GOOGLE_ADS_CUSTOMER_ID`,
  `GOOGLE_ADS_LOGIN_CUSTOMER_ID`. Sem secret, responde `configurado: false` em vez de falhar.
- **Google Drive por pessoa, só no navegador** (desde 14/12/2026): cada um conecta o próprio Drive
  na tela Google Drive (Google Identity Services, escopo `drive.readonly`). O access token vive só
  na memória da aba (`src/lib/useGoogleDrive.ts`); no `localStorage` só a marca
  `assiscarrer.drive.conectado`. **Nunca** levar o token ou dados do Drive para o servidor: com escopo
  restrito isso obrigaria a avaliação de segurança paga do Google. App OAuth no Cloud da Profix,
  ID em `VITE_GOOGLE_CLIENT_ID` (variable do GitHub, pública). Guia em `docs/guia-conectar-drive.md`.
- WhatsApp: planejado p/ fase futura.

## Convenções
- UI e textos em **pt-BR**. Cores da marca: navy `#1c2d40`, terracota `#a96d3e`, areia `#f5f0eb`.

## Publicação
- Pages (`.github/workflows/pages.yml`) roda em todo push para `main`; Edge Functions
  (`functions.yml`) só quando muda `supabase/functions/**`, `supabase/config.toml` ou o próprio
  workflow (ou manualmente).
- GitHub, variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_PROJECT_REF`, `VITE_GOOGLE_CLIENT_ID`
  (opcionais: `PORTAL_BASE_PATH`, `PORTAL_URL`). Secret: `SUPABASE_ACCESS_TOKEN`.
- Secrets das Edge Functions (os do Google para o Analytics) entram por
  `supabase secrets set`, nunca em arquivos.
- Teste local do build estático: `VITE_BASE_PATH=/assiscarrer_portal/ npm run build`, copiar
  `dist/client/_shell.html` para `index.html` e `404.html`, `node scripts/servir-dist.mjs`.
  No Git Bash o MSYS converte `/assiscarrer_portal/` em caminho do Windows: usar PowerShell
  ou `MSYS_NO_PATHCONV=1`.
- `vite.config.ts` fixa `routesDirectory`/`generatedRouteTree` em caminho absoluto: o plugin resolve
  pelo `process.cwd()` e, subindo de outra pasta, gravava o import do router com caminho da máquina.
  Mesmo assim, antes de commitar confira que a linha é `import type { getRouter } from './router.tsx'`.
