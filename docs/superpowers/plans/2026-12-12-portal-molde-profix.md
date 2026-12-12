# Portal Assis Carrer no molde Profix — plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Reescrever o portal (hoje Next.js) como SPA estática no GitHub Pages + Supabase, com a mesma estrutura do `profixlab_portal_interno`.

**Architecture:** TanStack Start em modo SPA gera `dist/client` (shell prerenderizado) publicado pelo Pages. O front fala direto com as tabelas do Supabase (RLS da migration `20261212000000` é a fronteira); só o que precisa de credencial Google vira Edge Function (`analytics`, `drive`) no roteador `POST { acao, dados }` com contratos em `supabase/functions/_shared/contratos`.

**Tech Stack:** Vite 8, TanStack Start/Router 1.16x, React 19, Tailwind v4, shadcn/ui (new-york), react-query 5, recharts, lucide, zod, vitest (front), Deno 2 (Edge Functions, `deno test`).

**Spec:** `docs/superpowers/specs/2026-12-12-portal-molde-profix-design.md`

**Referência viva:** `C:\Users\gabri\Documents\claude\portal-interno-work\unzipped` (portal da Profix). Copiar de lá, simplificando: `vite.config.ts`, `src/router.tsx`, `src/lib/rpc.ts`, `src/routes/_authenticated/route.tsx`, `supabase/functions/_shared/{contexto,roteador}.ts`, `.github/workflows/{pages,functions}.yml`. Diferença obrigatória: aqui o schema é **`public`** (não `portal`), não há MCP/OAuth nem auditoria.

## Global Constraints
- UI e textos em pt-BR. Cores: navy `#1c2d40`, terracota `#a96d3e`, areia `#f5f0eb` (tokens de `src/app/globals.css` atual migram para `src/styles.css`).
- Supabase ref `jpthihuwerepwnlsrxxv`. Front usa só `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY` (a anon key). Nenhum segredo no front.
- `VITE_BASE_PATH` = `/assiscarrer_portal/` no Pages; `/` local.
- Papéis e `ACCESS_MATRIX` idênticos ao `src/lib/constants.ts` atual (módulos `dashboard, crm, propostas, analytics, relatorios, whatsapp, trabalho, drive, admin`).
- Escrita de projeto só admin/marketing; atualizações e demandas todos os papéis (espelha o RLS).
- Sem SDK Node do Google nas Edge Functions: REST direto.
- Drive preso à pasta do secret `DRIVE_ROOT_FOLDER_ID`; sem credencial a ação responde `{ configurado: false }`.
- Relatório: GA4 segue `periodo_inicio`/`periodo_fim` escolhidos.
- Dev server na porta 3123 (entrada `assiscarrer-portal` do launch.json da pasta `claude` já aponta para ela).
- Toda mudança de banco é migration nova em `supabase/migrations/`.

## Review Focus
1. Deep link com F5 em `/assiscarrer_portal/trabalho/<id>` no Pages → abre o projeto (404.html + basepath). Coberto na Task 8 (build estático servido com prefixo).
2. Usuário com `ativo = false` faz login → vê "Seu acesso está desativado" e sai; nunca uma tela em branco. Teste na Task 1.
3. Marketing ou arquiteta abrindo URL de módulo proibido (`/admin`, `/crm`) → redireciona para `/`. Teste na Task 1.
4. Relatório num período sem leads e sem GA4 configurado → grava com `totalLeads: 0` e `ga4: null`, sem erro. Teste na Task 6.
5. `listarArquivos` com `folderId` fora da raiz (ou pasta irmã) → 403. Teste na Task 6.

---

### Task 1: Base SPA, login, guarda e moldura

**Files:**
- Delete: `src/app/**`, `src/proxy.ts`, `src/lib/supabase/**`, `src/lib/auth.ts`, `next.config.ts`, `postcss.config.mjs`, `eslint.config.mjs`, `public/*.svg` do Next, `AGENTS.md`
- Create: `vite.config.ts`, `src/router.tsx`, `src/routes/__root.tsx`, `src/routes/login.tsx`, `src/routes/_authenticated/route.tsx`, `src/routes/_authenticated/index.tsx` (placeholder "Dashboard"), `src/integrations/supabase/client.ts`, `src/lib/acesso.ts`, `src/lib/acesso.test.ts`, `src/components/portal/{PortalShell,Sidebar,Carregando,PageHeader,StatusBadge,Avatar,Modal}.tsx`, `src/styles.css`, `components.json`, `index` de componentes shadcn usados (`button, input, label, select, textarea, dialog, card, badge, sonner`)
- Modify: `package.json` (scripts `dev: vite dev --port 3123`, `build`, `test: vitest run`, `typecheck: tsc --noEmit`), `tsconfig.json` (paths `@/*`, `@contratos/*`, include `supabase/functions/_shared/contratos/**/*.ts`), `.gitignore` (`dist`, `.env*`), `src/lib/constants.ts` (mantém tabelas de status/rótulos; `NAV` passa a usar `to` do router), `src/lib/utils.ts`
- Keep: `src/lib/types/database.ts`, `supabase/migrations/**`, `docs/**`

**Interfaces:**
- Produces: `supabase` (client tipado `Database`, schema `public`) em `@/integrations/supabase/client`; `canAccess(role: UserRole, modulo: Modulo): boolean` e `type Modulo` em `@/lib/acesso`; contexto da rota `_authenticated`: `{ user: User, profile: Profile }`; helper `exigirModulo(modulo: Modulo)` para `beforeLoad` das rotas filhas (lança `redirect({ to: "/" })`); `<PageHeader titulo subtitulo acoes? />`, `<Modal aberto onFechar titulo>`, `<StatusBadge label color />`, `<Avatar nome url? />`.
- `.env.local` passa a ter `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY` (mesmos valores das `NEXT_PUBLIC_*` atuais).

- [ ] **Step 0: Criar a branch `molde-profix` a partir da `main`** (todo o trabalho fica nela até a Task 8).
- [ ] **Step 1: Escrever `src/lib/acesso.test.ts`**
```ts
expect(canAccess("arquiteta", "crm")).toBe(false)
expect(canAccess("arquiteta", "trabalho")).toBe(true)
expect(canAccess("marketing", "admin")).toBe(false)
expect(canAccess("admin", "admin")).toBe(true)
expect(destinoAposLogin(profileInativo)).toBe("desativado")
expect(destinoAposLogin(profileAtivo)).toBe("portal")
```
- [ ] **Step 2: `npm run test` falha** (módulo não existe).
- [ ] **Step 3: Implementar `src/lib/acesso.ts`** com `ACCESS_MATRIX` copiada de `constants.ts`, `canAccess` e `destinoAposLogin(p: Pick<Profile,"ativo"> | null): "portal" | "desativado"` (null → "desativado").
- [ ] **Step 4: Base do app.** Trocar dependências (remover `next`, `@supabase/ssr`, `eslint-config-next`, `@google-analytics/data`, `google-ads-api`, `googleapis`; adicionar as do Profix listadas em Tech Stack). `vite.config.ts` = o da Profix sem `envDefine` de servidor e sem `importProtection` extra. `_authenticated/route.tsx`: `beforeLoad` faz `getUser()`, lê o profile; sem usuário → `/login`; `destinoAposLogin === "desativado"` → `signOut()` e `/login?motivo=desativado`. `login.tsx` mostra a mensagem "Seu acesso está desativado. Fale com o administrador." quando `motivo=desativado`. Sidebar filtra `NAV` por `canAccess`.
- [ ] **Step 5: `npm run test` passa; `npm run typecheck` e `npm run build` passam; `dist/client/_shell.html` existe.**
- [ ] **Step 6: Conferir no navegador** (preview `assiscarrer-portal`): login com o admin do Gabriel não é possível pelo agente — criar usuário de teste só com OK do Gabriel; sem isso, conferir que `/` redireciona para `/login` e que a tela de login renderiza com a marca.
- [ ] **Step 7: Commit** `Base SPA no molde Profix: login, guarda e moldura`.

### Task 2: Dashboard e CRM

**Files:**
- Create: `src/lib/metricas.ts`, `src/lib/metricas.test.ts`, `src/routes/_authenticated/index.tsx` (substitui placeholder), `src/routes/_authenticated/crm.tsx`, `src/components/crm/{CrmBoard,LeadModal}.tsx`
- Reference: `src/app/(portal)/page.tsx`, `crm/*` do commit `7c8389b` (via `git show`)

**Interfaces:**
- Consumes: `supabase`, `exigirModulo`, `PageHeader`, `Modal`, `StatusBadge`, `LEAD_STATUS`, `LEAD_PIPELINE`, `PROJECT_STATUS`.
- Produces: `resumoDashboard(leads: Pick<Lead,"status"|"valor_estimado">[], projetos: Pick<Project,"status"|"data_entrega"|"nome"|"id">[], hoje: Date): { totalLeads; leadsAbertos; pipeline; projetosAtivos; proximasEntregas: Project[]; funil: Record<LeadStatus, number> }`.

- [ ] **Step 1: Testes de `resumoDashboard`**: leads `[novo 1000, ganho 5000, perdido 300, proposta null]` → `leadsAbertos 2`, `pipeline 1000`; projetos `entregue` não contam em `projetosAtivos`; `proximasEntregas` só datas ≥ hoje, ordenadas, máximo 5; funil tem as 6 chaves mesmo zeradas.
- [ ] **Step 2: Falha.** **Step 3: Implementar** (regras iguais às de `src/app/(portal)/page.tsx` no commit `7c8389b`). **Step 4: Passa.**
- [ ] **Step 5: Telas** com react-query (`queryKey: ["leads"]`, invalidar após criar/editar/mover/excluir). CRM: `exigirModulo("crm")`.
- [ ] **Step 6: Conferir no navegador** criar, mover e excluir um lead; Dashboard reflete.
- [ ] **Step 7: Commit** `Dashboard e CRM`.

### Task 3: Propostas

**Files:**
- Create: `src/routes/_authenticated/propostas.index.tsx`, `src/routes/_authenticated/propostas.$id.tsx`, `src/components/propostas/{ProposalsView,ProposalModal}.tsx`, `src/components/portal/PrintButton.tsx`
- Reference: `src/app/(portal)/propostas/**` do commit `7c8389b`

**Interfaces:**
- Consumes: Task 1/2 helpers; `type ConteudoProposta = { cliente?: string; escopo?: string; prazo?: string; condicoes?: string }` (em `src/lib/constants.ts`).

- [ ] **Step 1: Telas** iguais às atuais; documento com classes de impressão (`no-print`, `print-doc`) migradas para `styles.css`. Proposta inexistente → "Proposta não encontrada" com link de volta.
- [ ] **Step 2: `npm run typecheck && npm run build` passam.**
- [ ] **Step 3: Conferir no navegador**: criar proposta ligada a lead, abrir documento, prévia de impressão sem a barra.
- [ ] **Step 4: Commit** `Propostas`.

### Task 4: Área de trabalho (projetos, atualizações, demandas)

**Files:**
- Create: `src/routes/_authenticated/trabalho.index.tsx`, `src/routes/_authenticated/trabalho.$id.tsx`, `src/components/trabalho/{ProjectsView,ProjectModal,ProjectHeaderActions,UpdateComposer,TasksBoard}.tsx`, `src/components/portal/ImageUploader.tsx`
- Reference: `src/app/(portal)/trabalho/**`, `src/components/ImageUploader.tsx` do commit `7c8389b`

**Interfaces:**
- Consumes: `profile.role` do contexto `_authenticated` para esconder Editar/Excluir/Novo projeto de quem não é admin/marketing (`canEditarProjeto(role)` em `@/lib/acesso`, com teste: arquiteta → false).
- ImageUploader: upload em `project-images` com caminho `${crypto.randomUUID()}.${ext}`, devolve URL pública.

- [ ] **Step 1: Teste `canEditarProjeto`** (admin, marketing → true; arquiteta → false). **Step 2: Falha. Step 3: Implementar. Step 4: Passa.**
- [ ] **Step 5: Telas.** Exclusão de atualização/demanda pede confirmação.
- [ ] **Step 6: Conferir no navegador**: projeto, atualização com imagem (este é o primeiro teste real de upload), demanda movida entre colunas.
- [ ] **Step 7: Commit** `Área de trabalho`.

### Task 5: Administração

**Files:**
- Create: `src/routes/_authenticated/admin.tsx`, `src/components/admin/{CreateUserForm,UserRow,ChangeOwnPassword}.tsx`
- Reference: `src/app/(portal)/admin/**` do commit `7c8389b`

**Interfaces:**
- Consumes: RPCs `admin_create_user(p_email, p_nome, p_role, p_senha) → uuid`, `admin_set_password(p_user, p_senha)`; `supabase.auth.updateUser({ password })`.

- [ ] **Step 1: Tela** com `exigirModulo("admin")`. Erros das RPCs aparecem como mensagem (texto do banco já em pt-BR). Admin não pode desativar a si mesmo (botão desabilitado na própria linha).
- [ ] **Step 2: typecheck/build passam.**
- [ ] **Step 3: Conferir no navegador** só com OK do Gabriel para criar usuário de teste; senão, conferir renderização e o bloqueio de rota para não-admin via Task 1.
- [ ] **Step 4: Commit** `Administração`.

### Task 6: Edge Functions `analytics` e `drive`

**Files:**
- Create: `supabase/config.toml` (`project_id = "jpthihuwerepwnlsrxxv"`, `[functions.analytics] verify_jwt = true`, `[functions.drive] verify_jwt = true`), `supabase/functions/_shared/{contexto,roteador,permissoes,google,mod}.ts`, `supabase/functions/_shared/contratos/{analytics,drive}.ts`, `supabase/functions/analytics/index.ts`, `supabase/functions/analytics/relatorio.ts`, `supabase/functions/analytics/relatorio_test.ts`, `supabase/functions/drive/index.ts`, `supabase/functions/drive/raiz.ts`, `supabase/functions/drive/raiz_test.ts`, `src/lib/rpc.ts`, `src/lib/analytics.ts`, `src/lib/drive.ts`

**Interfaces:**
- `contexto.ts`/`roteador.ts`: cópia da Profix sem `db.schema: "portal"`, sem `paraMcp`/OAuth. `permissoes.ts`: `exigirPapel(ctx, ...papeis: UserRole[])` lê `profiles.role` e `ativo` com o client do usuário; 403 "Sem permissão." se falhar.
- `google.ts`: `accessToken(): Promise<string | null>` (POST `https://oauth2.googleapis.com/token` com `GOOGLE_CLIENT_ID/SECRET/REFRESH_TOKEN`; null se faltar algum).
- Contratos (só tipos):
  - `Ga4Entrada = { inicio: string; fim: string }` → `Ga4Saida = { configurado: false } | { configurado: true; totais: { usuarios: number; sessoes: number; visualizacoes: number; conversoes: number }; porDia: { data: string; usuarios: number; sessoes: number }[]; canais: { canal: string; sessoes: number }[] }` (mesmas métricas que `src/lib/integrations/ga4.ts` do commit `7c8389b` mostra hoje).
  - `AdsEntrada = { inicio: string; fim: string }` → `AdsSaida = { configurado: false } | { configurado: true; totais: { custo: number; cliques: number; impressoes: number; conversoes: number }; campanhas: { nome: string; custo: number; cliques: number; conversoes: number }[] }`.
  - `GerarRelatorioEntrada = { titulo?: string; periodo_inicio: string; periodo_fim: string }` → `{ id: string }`.
  - `ListarArquivosEntrada = { folderId?: string }` → `{ configurado: false } | { configurado: true; pasta: { id: string; nome: string }; caminho: { id: string; nome: string }[]; arquivos: { id: string; nome: string; mimeType: string; link: string; modificado: string }[] }`.
- `relatorio.ts`: `agregarLeads(leads: { status: LeadStatus; origem: string | null; valor_estimado: number | null }[]): { totalLeads; porStatus; porOrigem; pipeline; ganhos; valorGanho }` (regras de `src/app/(portal)/relatorios/actions.ts` do commit `7c8389b`; origem nula → "Sem origem").
- `raiz.ts`: `dentroDaRaiz(folderId: string, raiz: string, pais: (id: string) => Promise<string[]>): Promise<boolean>` — sobe pelos parents até achar `raiz` (true) ou acabar (false); limite de 20 níveis.
- Front: `src/lib/rpc.ts` = cópia da Profix; `src/lib/analytics.ts` exporta `ga4Overview`, `adsOverview`, `gerarRelatorio`; `src/lib/drive.ts` exporta `listarArquivos`.
- Ações: `analytics.ga4Overview` e `adsOverview` exigem admin/marketing; `gerarRelatorio` exige admin/marketing, lê leads do período com o client do usuário, chama GA4 do mesmo período (`ga4: null` se não configurado) e grava `reports` com `created_by = ctx.userId`. `drive.listarArquivos` exige qualquer papel ativo; `folderId` ausente = raiz; fora da raiz → 403 "Pasta fora da área do portal."
- Ads REST: `POST https://googleads.googleapis.com/v23/customers/{GOOGLE_ADS_CUSTOMER_ID}/googleAds:search` com headers `developer-token`, `login-customer-id` (se `GOOGLE_ADS_LOGIN_CUSTOMER_ID`).

- [ ] **Step 1: Testes Deno**: `agregarLeads([])` → zeros e objetos vazios; com `{ganho, 1000}` e `{novo, 500, origem null}` → `pipeline 500`, `valorGanho 1000`, `porOrigem["Sem origem"] 1`. `dentroDaRaiz`: raiz direta → true; neta → true; irmã da raiz → false; ciclo/limite → false.
- [ ] **Step 2: `deno test supabase/functions` falha.** **Step 3: Implementar.** **Step 4: Passa; `deno check --node-modules-dir=none supabase/functions/*/index.ts` passa; `npm run typecheck` passa (contratos compartilhados).**
- [ ] **Step 5: Publicar as funções** (`npx supabase functions deploy analytics drive --project-ref jpthihuwerepwnlsrxxv --use-api`, com `SUPABASE_ACCESS_TOKEN` da variável de usuário) e definir o secret `PORTAL_ORIGIN=http://localhost:3123,https://gabrielamaral217.github.io`. Secrets Google **só com OK explícito do Gabriel** (vêm de `~/.assiscarrer`).
- [ ] **Step 6: Commit** `Edge Functions analytics e drive`.

### Task 7: Telas Analytics, Relatórios, Drive e WhatsApp

**Files:**
- Create: `src/routes/_authenticated/{analytics,relatorios.index,relatorios.$id,drive,whatsapp}.tsx`, `src/components/analytics/Charts.tsx`, `src/components/relatorios/GenerateForm.tsx`, `src/components/portal/ConnectCard.tsx`
- Reference: telas equivalentes do commit `7c8389b`

**Interfaces:**
- Consumes: `ga4Overview`, `adsOverview`, `gerarRelatorio`, `listarArquivos` (Task 6). `configurado: false` → `ConnectCard` com o texto de como ligar.
- Analytics: seletor de período (padrão últimos 28 dias). Drive: lista os projetos com `drive_folder_url` (link) + navegador com trilha (`caminho`) clicável.

- [ ] **Step 1: Telas.** **Step 2: typecheck/build passam.**
- [ ] **Step 3: Conferir no navegador**: sem secrets Google → cards "não configurado"; gerar relatório num período vazio (Review Focus 4) e abrir o relatório para impressão; com secrets (se aprovados) → números do GA4 batem com o GA4 no mesmo período.
- [ ] **Step 4: Commit** `Analytics, relatórios, Drive e WhatsApp`.

### Task 8: Publicação (Pages + CI) e documentação

**Files:**
- Create: `.github/workflows/pages.yml` (cópia da Profix; `VITE_PORTAL_BASE_URL` padrão `https://gabrielamaral217.github.io/{repo}`), `.github/workflows/functions.yml` (cópia da Profix com `deno test` antes do deploy), `scripts/servir-dist.mjs` (serve `dist/client` sob `/assiscarrer_portal/` com fallback para `404.html`)
- Modify: `CLAUDE.md` (stack nova, comandos, deploy, Edge Functions, secrets), `README.md`

- [ ] **Step 1: Build com `VITE_BASE_PATH=/assiscarrer_portal/`**, copiar shell para `index.html`/`404.html`, servir com `scripts/servir-dist.mjs` e conferir Review Focus 1: F5 em `/assiscarrer_portal/trabalho/<id>` abre o projeto; assets carregam.
- [ ] **Step 2: Commit** `Workflows do Pages e das Edge Functions`.
- [ ] **Step 3: Configurar o GitHub** (com `gh`): Pages com source "GitHub Actions"; variables `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_PROJECT_REF`; secret `SUPABASE_ACCESS_TOKEN` (pedir OK ao Gabriel antes de gravar o token no GitHub).
- [ ] **Step 4: Supabase Auth**: Site URL `https://gabrielamaral217.github.io/assiscarrer_portal/` e Redirect URLs com ela + `http://localhost:3123/**`.
- [ ] **Step 5: Merge na `main` com OK do Gabriel; acompanhar os dois workflows até verde; abrir o endereço do Pages e conferir login + Review Focus 1–3.**
- [ ] **Step 6: Atualizar memória do projeto (Pages no ar, endereço, secrets definidos).**
