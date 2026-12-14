# Conectar o Google Drive pelo portal — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** O admin conecta a conta Google do escritório por um botão em Administração e escolhe a pasta raiz; o Drive do portal passa a usar essa conexão.

**Architecture:** Fluxo OAuth "web server": a function `drive` (com sessão) gera a URL de autorização e guarda um estado; a function nova `drive-retorno` (sem JWT) recebe o code, troca por tokens e grava o refresh token numa tabela sem policies (só service role). `listarArquivos` usa a conexão e, sem ela, os secrets de hoje.

**Tech Stack:** Supabase Edge Functions (Deno 2.9, supabase-js 2), Postgres/RLS, React 19 + react-query 5 + TanStack Router, vitest, `deno test`.

**Spec:** `docs/superpowers/specs/2026-12-14-drive-conexao-design.md`

## Global Constraints

- Refresh token, access token, client secret e `code` nunca vão para resposta HTTP, log, front ou git.
- Escopos exatos: `https://www.googleapis.com/auth/drive.readonly openid email`; `access_type=offline`, `prompt=consent`, `include_granted_scopes=true`.
- Endereço de retorno: `${SUPABASE_URL}/functions/v1/drive-retorno` (produção: `https://jpthihuwerepwnlsrxxv.supabase.co/functions/v1/drive-retorno`).
- Estado: 32 bytes aleatórios em base64url, vale 10 minutos, uso único.
- `voltar` só é aceito se a origem estiver em `PORTAL_ORIGIN` (lista por vírgula); sem `PORTAL_ORIGIN`, recusa.
- Ações de conexão (`iniciarConexao`, `statusConexao`, `listarPastas`, `definirRaiz`, `desconectar`) exigem `admin` ativo; `listarArquivos` continua para os três papéis.
- Analytics continua com `accessToken()` dos secrets; não lê a conexão.
- Mudança de banco só por migration nova; textos de UI em pt-BR.

## Review Focus

- Admin conecta, mas a conta não tem a pasta antiga: `listarArquivos` sem raiz definida responde `configurado: false` (com motivo "escolha a pasta"), não 500.
- Google devolve o retorno sem `refresh_token` (conta já autorizada antes): grava erro amigável `?drive=erro&motivo=sem_refresh`, não apaga a conexão existente.
- Estado vencido, repetido ou de usuário que deixou de ser admin: redireciona com erro, não grava.
- Refresh token revogado pelo usuário no Google: `listarArquivos` responde 502 "Reconecte o Google Drive em Administração." em vez de erro cru.
- `voltar` com origem estranha (`https://evil.example`): recusado em `iniciarConexao`.

---

### Task 1: Tabelas da conexão

**Files:**
- Create: `supabase/migrations/20261214020000_google_conexao.sql`
- Create: `supabase/tests/google_conexao.sql`

**Interfaces:**
- Produces: `public.google_conexao(id text pk default 'drive' check (id = 'drive'), refresh_token text not null, email text, conectado_por uuid references profiles on delete set null, conectado_em timestamptz not null default now(), pasta_raiz_id text, pasta_raiz_nome text)`; `public.google_conexao_estado(estado text pk, user_id uuid not null references profiles on delete cascade, voltar text not null, expira_em timestamptz not null default now() + interval '10 minutes')`. As duas com RLS ligado e nenhuma policy; `revoke all ... from anon, authenticated`.

- [ ] **Step 1: Teste** em `supabase/tests/google_conexao.sql`, no estilo de `supabase/tests/ajustes_fila.sql` (usuário admin de teste `00000000-0000-4000-8000-0000000002c1`):
  - G1: como postgres, insere uma conexão e um estado (ok).
  - G2: como admin autenticado, `select count(*) from google_conexao` → erro de permissão ou 0 linhas; idem `google_conexao_estado`.
  - G3: como admin autenticado, `insert into google_conexao` → recusado.
- [ ] **Step 2:** `node scripts/sql-teste.mjs supabase/tests/google_conexao.sql` → falha (tabela não existe).
- [ ] **Step 3:** escrever a migration.
- [ ] **Step 4:** `node scripts/sql-teste.mjs supabase/migrations/20261214020000_google_conexao.sql supabase/tests/google_conexao.sql` → `status 201`.
- [ ] **Step 5:** commit. (Aplicar em produção só com o OK do Gabriel, pelo controlador.)

### Task 2: Regras puras do OAuth

**Files:**
- Create: `supabase/functions/_shared/oauth.ts`, `supabase/functions/_shared/oauth_test.ts`

**Interfaces:**
- Produces:
  - `ESCOPOS_DRIVE: string` (valor das Global Constraints)
  - `urlAutorizacao(p: { clientId: string; redirectUri: string; estado: string }): string` — `https://accounts.google.com/o/oauth2/v2/auth?...` com `response_type=code` e os parâmetros fixos.
  - `voltarPermitido(voltar: string, origens: string[]): boolean` — URL válida, `https:` ou `http://localhost`, origem exatamente na lista (sem barra final).
  - `emailDoIdToken(idToken: string): string | null` — decodifica o payload base64url do JWT e devolve `email`.
  - `novoEstado(): string` — 32 bytes de `crypto.getRandomValues` em base64url.
  - `destinoRetorno(voltar: string, resultado: "conectado" | "erro", motivo?: string): string` — acrescenta `drive=` (e `motivo=`) preservando a query existente.

- [ ] **Step 1: Testes** (`deno test`): URL contém `access_type=offline`, `prompt=consent`, o `state` e o `redirect_uri` codificados; `voltarPermitido("https://gabrielamaral217.github.io/assiscarrer_portal/admin", ["https://gabrielamaral217.github.io"])` → true; `https://evil.example/x` → false; `javascript:alert(1)` → false; lista vazia → false; `emailDoIdToken` de um JWT montado no teste → o e-mail; lixo → null; `novoEstado()` tem 43 caracteres e dois seguidos diferem; `destinoRetorno("https://x.io/a?b=1","erro","sem_refresh")` → `https://x.io/a?b=1&drive=erro&motivo=sem_refresh`.
- [ ] **Step 2:** `deno test --node-modules-dir=none supabase/functions/_shared/oauth_test.ts` → falha.
- [ ] **Step 3:** implementar.
- [ ] **Step 4:** mesmo comando → passa.
- [ ] **Step 5:** commit.

### Task 3: Conexão na function `drive`

**Files:**
- Create: `supabase/functions/drive/conexao.ts`, `supabase/functions/drive/conexao_test.ts`
- Modify: `supabase/functions/drive/index.ts`, `supabase/functions/_shared/contratos/drive.ts`, `supabase/functions/_shared/google.ts`

**Interfaces:**
- Consumes: Task 1 (tabelas), Task 2 (`urlAutorizacao`, `voltarPermitido`, `novoEstado`, `ESCOPOS_DRIVE`).
- Produces (contratos em `_shared/contratos/drive.ts`):
  - `StatusConexaoSaida = { conectado: false; legado: boolean } | { conectado: true; email: string | null; conectadoEm: string; pasta: { id: string; nome: string } | null }` (`legado` = secrets antigos presentes).
  - `IniciarConexaoEntrada = { voltar: string }`, `IniciarConexaoSaida = { url: string }`.
  - `ListarPastasEntrada = { folderId?: string }`, `ListarPastasSaida = { pasta: { id: string; nome: string } | null; pastas: { id: string; nome: string; drive?: true }[] }`.
  - `DefinirRaizEntrada = { folderId: string }`, `DefinirRaizSaida = { pasta: { id: string; nome: string } }`.
  - `ListarArquivosSaida` ganha `{ configurado: false; motivo?: "sem_pasta" }`.
- Em `google.ts`: `trocarRefresh(refresh: string): Promise<string>` (extraído de `accessToken`, que passa a usá-lo); erro `invalid_grant` vira `ErroHttp(502, "Reconecte o Google Drive em Administração.")`.
- Em `conexao.ts`: `fonteDrive(conexao, env): { refresh: string; raiz: string | null } | null` — pura: conexão do portal primeiro (raiz = `pasta_raiz_id`), senão secrets (`GOOGLE_REFRESH_TOKEN` + `DRIVE_ROOT_FOLDER_ID`), senão null. `lerConexao()` usa o client `admin` (service role).

- [ ] **Step 1: Testes** de `fonteDrive`: conexão com pasta → refresh e raiz da conexão; conexão sem pasta → raiz null; sem conexão com secrets → secrets; sem nada → null; conexão tem prioridade sobre secrets.
- [ ] **Step 2:** rodar → falha.
- [ ] **Step 3:** implementar `conexao.ts`, as ações novas no `index.ts` (todas com `exigirPapel(ctx, "admin")`, menos `listarArquivos`) e o ajuste em `listarArquivos` (`fonteDrive` null → `{configurado:false}`; raiz null → `{configurado:false, motivo:"sem_pasta"}`). `listarPastas` sem `folderId`: `q = 'root' in parents and mimeType='application/vnd.google-apps.folder' and trashed=false` + `GET /drive/v3/drives` (marcados `drive: true`); com `folderId`: subpastas (validar o id com o mesmo regex de `listarArquivos`). `definirRaiz` lê o nome pela API e grava. `desconectar` chama `https://oauth2.googleapis.com/revoke` (ignora falha) e apaga a linha. `iniciarConexao` recusa com 400 "Endereço de retorno inválido." se `voltarPermitido` falhar e com `ErroHttp(412, "App do Google não configurado.")` sem `GOOGLE_CLIENT_ID`.
- [ ] **Step 4:** `deno test --node-modules-dir=none supabase/functions` e `deno check --node-modules-dir=none supabase/functions/*/index.ts` → passam.
- [ ] **Step 5:** commit.

### Task 4: Function `drive-retorno`

**Files:**
- Create: `supabase/functions/drive-retorno/index.ts`, `supabase/functions/drive-retorno/retorno.ts`, `supabase/functions/drive-retorno/retorno_test.ts`
- Modify: `supabase/config.toml` (`[functions.drive-retorno] verify_jwt = false`), `.github/workflows/functions.yml` (deploy da nova)

**Interfaces:**
- Consumes: Task 2 (`emailDoIdToken`, `destinoRetorno`), Task 1.
- `processarRetorno(params: URLSearchParams, deps): Promise<string>` (devolve a URL de destino) com `deps = { consumirEstado(estado) -> {user_id, voltar} | null, ehAdminAtivo(userId) -> boolean, trocarCode(code) -> {refresh_token?, id_token?}, gravar(c) }`. Regras: sem `state` ou estado inexistente/vencido → página de texto simples 400 "Link de conexão vencido. Volte ao portal e tente de novo." (não há `voltar` confiável); `error` do Google → `destinoRetorno(voltar,"erro","negado")`; usuário não admin → `"erro","sem_permissao"`; sem `refresh_token` → `"erro","sem_refresh"` e não grava; sucesso → grava (upsert id `'drive'`, mantendo `pasta_raiz_*` se o e-mail for o mesmo, zerando se mudou) e `"conectado"`.
- `index.ts` só aceita GET, monta os deps com o client `admin` e responde `302 Location`.

- [ ] **Step 1: Testes** de `processarRetorno` cobrindo cada regra acima com deps falsos (inclusive: `consumirEstado` chamado uma vez; `gravar` não chamado nos erros).
- [ ] **Step 2:** rodar → falha.
- [ ] **Step 3:** implementar. `consumirEstado` = `delete ... where estado = $1 and expira_em > now() returning user_id, voltar`.
- [ ] **Step 4:** `deno test` + `deno check` → passam.
- [ ] **Step 5:** commit.

### Task 5: Tela em Administração e no Drive

**Files:**
- Create: `src/components/admin/ConexaoDrive.tsx`, `src/components/admin/SeletorPasta.tsx`, `src/lib/drive.test.ts`
- Modify: `src/lib/drive.ts`, `src/routes/_authenticated/admin.tsx`, `src/routes/_authenticated/drive.tsx`

**Interfaces:**
- Consumes: contratos da Task 3.
- `src/lib/drive.ts` ganha `statusConexao`, `iniciarConexao`, `listarPastas`, `definirRaiz`, `desconectar` e a função pura `mensagemRetorno(param: string | null, motivo: string | null): { tipo: "sucesso" | "erro"; texto: string } | null` com os textos: conectado → "Google Drive conectado. Agora escolha a pasta raiz."; negado → "A autorização foi cancelada no Google."; sem_permissao → "Só um administrador pode conectar o Drive."; sem_refresh → "O Google não liberou o acesso contínuo. Remova o acesso do portal em myaccount.google.com/permissions e conecte de novo."; outro erro → "Não foi possível conectar o Google Drive.".

- [ ] **Step 1: Teste** `src/lib/drive.test.ts` para `mensagemRetorno` (cada caso + `null`).
- [ ] **Step 2:** `npx vitest run src/lib/drive.test.ts` → falha.
- [ ] **Step 3:** implementar. `ConexaoDrive`: card no topo de Administração; desconectado → texto + botão "Conectar Google Drive" (chama `iniciarConexao({ voltar: window.location.href sem query })` e faz `window.location.assign(url)`; erro 412 vira "Falta configurar o app do Google (veja o guia)"); conectado → e-mail, data, pasta raiz ou "nenhuma pasta escolhida", botões "Escolher pasta"/"Trocar pasta" e "Desconectar" (com `confirm`). Ao montar, lê `?drive=`/`?motivo=`, mostra `toast` com `mensagemRetorno` e limpa a query (`navigate({ search: {} , replace: true })`). `SeletorPasta`: modal com trilha, lista de pastas (clique entra), "Usar esta pasta" (desabilitado na lista inicial). Invalidar `["drive-conexao"]` e `["drive"]` ao mudar. Em `drive.tsx`: `motivo === "sem_pasta"` mostra "O Drive está conectado, falta escolher a pasta raiz em Administração."; o `ConnectCard` de não conectado diz "O administrador conecta em Administração." (trocar `textoNaoConectado` só nesse uso).
- [ ] **Step 4:** `npx vitest run`, `npm run typecheck` → passam. Conferir `src/routeTree.gen.ts` com `import type { getRouter } from './router.tsx'`.
- [ ] **Step 5:** commit.

### Task 6: Documentação e guia do Google

**Files:**
- Modify: `CLAUDE.md` (seção Integrações: conexão pelo portal, tabelas, `drive-retorno`, ordem de prioridade)
- Create: `docs/guia-conectar-drive.md` — passo a passo para o Gabriel: criar projeto no Google Cloud, ativar a Google Drive API, tela de consentimento (Externo; publicar "Em produção"; escopos do Drive só leitura), cliente OAuth "Aplicativo da Web" com o URI de retorno exato, e os comandos `supabase secrets set GOOGLE_CLIENT_ID=...` / `GOOGLE_CLIENT_SECRET=...` (sem valores), depois Administração → Conectar.

- [ ] **Step 1:** escrever; **Step 2:** commit.
