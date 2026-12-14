# Google Drive por pessoa — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Cada pessoa conecta o próprio Google Drive na tela Google Drive e navega pelas pastas direto do navegador; a conexão do escritório sai.

**Architecture:** Google Identity Services (token client) no front; chamadas à Drive API v3 com o access token da memória da aba; nada de token no servidor.

**Tech Stack:** React 19, react-query 5, TanStack Router, vitest; Supabase só para a lista de projetos.

**Spec:** `docs/superpowers/specs/2026-12-14-drive-por-pessoa-design.md`

## Global Constraints
- Escopo exato: `https://www.googleapis.com/auth/drive.readonly`. Nenhum token em `localStorage`, servidor, log ou URL; no `localStorage` só a chave `assiscarrer.drive.conectado` = `"1"`.
- Client ID por `import.meta.env.VITE_GOOGLE_CLIENT_ID`; sem ele a tela diz "O Google Drive ainda não foi habilitado no portal." e não quebra.
- Script do GIS: `https://accounts.google.com/gsi/client`, carregado sob demanda uma vez.
- Listagem: `supportsAllDrives=true&includeItemsFromAllDrives=true`, `fields=nextPageToken,files(id,name,mimeType,webViewLink,modifiedTime)`, `pageSize=1000`, segue `nextPageToken`, ordem `folder,name`, `trashed=false`.
- Ids que entram no `q` passam por `^[A-Za-z0-9_-]{5,128}$` (ou são o literal `root`).
- Token vencido (401 da API ou expiração local com folga de 60 s) → estado "Continuar no Drive", sem erro cru.
- Textos em pt-BR.

## Review Focus
- Pessoa sem acesso a uma pasta de projeto (404/403 da API): mensagem "Você não tem acesso a esta pasta no Google Drive." com link para abrir no Google.
- Link de projeto que não é de pasta (arquivo, link quebrado): fica só como link externo, sem navegação interna.
- Popup fechado ou recusado: volta ao estado anterior com aviso, sem travar o botão.
- Pasta com mais de 1000 itens: paginação traz todos.
- `VITE_GOOGLE_CLIENT_ID` ausente no build: tela explica, nada quebra.

---

### Task 1: Funções puras e cliente da Drive API
**Files:** Create `src/lib/googleDrive.ts`, `src/lib/googleDrive.test.ts`
**Produces:**
- `idDaPasta(url: string | null): string | null` — aceita `drive.google.com/drive/folders/<id>` (com `/u/N/`, query), `drive.google.com/drive/u/0/folders/<id>`, `?id=<id>` de `open?id=`; devolve null para arquivo (`/file/d/`), docs e lixo; valida o id.
- `tokenValido(t: { expiraEm: number } | null, agora: number): boolean` — folga de 60 s.
- `class ErroDrive extends Error { status: number }`.
- `listarPasta(token: string, pastaId: string, fetcher = fetch): Promise<ItemDrive[]>` com paginação; `pastaId` "root" ou id válido.
- `listarDrivesCompartilhados(token, fetcher = fetch): Promise<{id,nome}[]>` (paginação).
- `nomeDaPasta(token, id, fetcher = fetch): Promise<string>`.
- `ItemDrive = { id; nome; mimeType; link; modificado; pasta: boolean }`.
- [ ] Testes: `idDaPasta` (5 formatos válidos, arquivo, docs, null, id com caractere inválido); `tokenValido` (null, vencido, dentro da folga, válido); `listarPasta` com fetcher falso de duas páginas junta tudo e manda o `pageToken` na segunda; 401 vira `ErroDrive` status 401; id inválido lança antes do fetch.
- [ ] Rodar (falha) → implementar → `npx vitest run src/lib/googleDrive.test.ts` passa → commit.

### Task 2: Login do Google no navegador
**Files:** Create `src/lib/googleAuth.ts`, `src/lib/googleAuth.test.ts`
**Produces:**
- `carregarGis(): Promise<void>` (injeta o script uma vez; rejeita se falhar).
- `pedirToken(clientId: string, opcoes: { dica?: string }): Promise<{ token: string; expiraEm: number }>` — `initTokenClient` com o escopo, `prompt: ""`, resolve no callback, rejeita em `error_callback` (popup fechado) ou erro.
- `revogarToken(token: string): void`.
- `lembrarConectado(sim: boolean)`, `jaConectou(): boolean` (só a chave do `localStorage`).
- Hook `useGoogleDrive()` → `{ habilitado, estado: "desconectado" | "precisa_renovar" | "conectado", token, conectar(), desconectar(), marcarVencido() }`, token só em estado React.
- [ ] Testes: `lembrarConectado`/`jaConectou` (só "1", nada de token); `pedirToken` com `window.google` falso resolve com `expiraEm = agora + expires_in*1000` e rejeita no `error_callback`.
- [ ] falha → implementar → passa → commit.

### Task 3: Nova tela do Google Drive
**Files:** Modify `src/routes/_authenticated/drive.tsx`
- Sem client ID: aviso da Global Constraint. Desconectado: card "Conectar meu Google Drive" (texto: "Cada pessoa vê o Drive com as próprias permissões. O portal só lê; nada é alterado."). Precisa renovar: botão "Continuar no Drive".
- Conectado: início = "Pastas dos projetos" (projetos com `idDaPasta` válido abrem dentro do portal; os outros ficam como link externo), "Drives compartilhados", "Meu Drive" (lista de `root`). Dentro de pasta: trilha pela navegação (Início › … › atual), lista com pastas primeiro, arquivo abre `webViewLink` em nova aba, botão "Abrir no Google Drive". Erros: 401 → `marcarVencido()`; 403/404 → mensagem da Review Focus; outros → "Não foi possível consultar o Google Drive." Botão "Desconectar" discreto.
- [ ] `npm run typecheck`, `npx vitest run` → passam; conferir no navegador local sem client ID (aviso) → commit.

### Task 4: Retirar a conexão do escritório
**Files:** Delete `src/components/admin/ConexaoDrive.tsx`, `src/components/admin/SeletorPasta.tsx`, `src/lib/drive.ts`, `src/lib/drive.test.ts`, `supabase/functions/drive/**`, `supabase/functions/drive-retorno/**`, `supabase/functions/_shared/oauth.ts`, `oauth_test.ts`, `supabase/functions/_shared/contratos/drive.ts`, `supabase/tests/google_conexao.sql`; Modify `admin.tsx`, `supabase/config.toml`, `.github/workflows/functions.yml`; Create `supabase/migrations/20261214030000_remove_google_conexao.sql` (drop das duas tabelas); regenerar `src/lib/types/database.ts` depois de aplicar.
- Manter `_shared/google.ts` (`trocarRefresh` com env injetável e testes) para o Analytics.
- [ ] `deno test`, `deno check`, `npx vitest run`, `npm run typecheck` passam → commit. Migration e remoção das functions no Supabase só com OK do Gabriel.

### Task 5: Build, guia e documentação
**Files:** `.github/workflows/pages.yml` (`VITE_GOOGLE_CLIENT_ID: ${{ vars.VITE_GOOGLE_CLIENT_ID }}`), `.env.example`, `docs/guia-conectar-drive.md` (reescrever para o Cloud da Profix: origens JS, escopo, publicar, variable no GitHub, verificação), `CLAUDE.md`, spec antigo marcado como substituído.
- [ ] commit.
