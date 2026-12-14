# Projetos e fila de demandas: plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Transformar a Área de trabalho em Projetos (etapas do ciclo + rodada de ajuste) com uma fila de demandas por arquiteta, e agrupar o menu em Comercial e Projetos.

**Architecture:** Uma migration nova muda `projects` (status → etapa, rodada, caminho na rede) e `tasks` (vira demanda: tipo, prioridade, duas datas, observação, `concluida_em`), aperta o RLS e põe num trigger a regra "arquiteta só mexe no status e na observação da própria demanda". Uma RPC `registrar_ajuste_cliente` faz o ajuste numa operação. As regras puras (ordem da fila, próximas ações, ajuste permitido, agrupamento do menu) ficam em `src/lib` com teste; as telas usam essas funções.

**Tech Stack:** TanStack Start (SPA) + Router, React 19, react-query 5, Tailwind v4/shadcn, vitest; Supabase Postgres (RLS, plpgsql).

**Spec:** `docs/superpowers/specs/2026-12-14-projetos-e-fila-design.md`

## Global Constraints

- UI e textos em pt-BR. Cores da marca: navy `#1c2d40`, terracota `#a96d3e`, areia `#f5f0eb`.
- Migration nova em `supabase/migrations/20261214000000_projetos_e_fila.sql`, UTF-8; nunca editar `20261212000000_schema_inicial.sql`.
- "Gestor" = papel `admin` ou `marketing` (`public.has_role('{admin,marketing}')` no SQL, `canEditarProjeto(role)` no front). Gestor faz tudo com projetos e demandas, inclusive concluir demanda no próprio nome.
- Arquiteta: só altera `status` e `observacao` da demanda em que `assignee_id = auth.uid()`. Transições permitidas a ela: `a_fazer→fazendo`, `fazendo→em_revisao`, `fazendo→a_fazer`, `em_revisao→fazendo`. Observação editável em qualquer status menos `concluida`. Imposto no banco.
- Etapas (ordem): `medicao_briefing, estudo_3d, revisao_interna, render, apresentacao, com_cliente, executivo, revisao_executivo, entregue, pausado`. Rótulos: Medição e briefing, Estudo 3D, Revisão interna, Render, Apresentação, Com o cliente, Executivo, Revisão do executivo, Entregue, Pausado.
- Ajuste do cliente só nas etapas `com_cliente, executivo, revisao_executivo, entregue`: volta para `estudo_3d`, `rodada + 1`, grava em `project_updates` o texto `Ajuste do cliente: início da rodada N`.
- Demanda: tipo `estudo_3d|render|apresentacao|executivo|ajuste|outro` (rótulos Estudo 3D, Render, Apresentação, Executivo, Ajuste, Outro); prioridade `urgente|alta|normal`; status `a_fazer|fazendo|em_revisao|concluida` (A fazer, Fazendo, Em revisão, Concluída). Projeto e responsável obrigatórios.
- Ordem da fila: abertas (`a_fazer` e `fazendo`) numa lista, por prioridade (urgente, alta, normal), depois pela data mais cedo entre `data_revisao` e `data_cliente` (sem data vai para o fim da sua prioridade), depois `created_at` crescente. `em_revisao` em seção "Aguardando revisão" com a mesma ordem. Concluídas com `concluida_em` nos últimos 30 dias, mais recentes primeiro, seção recolhida.
- Data atrasada: demanda não concluída com `data_revisao` ou `data_cliente` < hoje (datas `YYYY-MM-DD` comparadas como texto, hoje por `isoLocal`).
- Menu: Dashboard · grupo **COMERCIAL** (CRM / Leads, Propostas, Analytics, Relatórios, WhatsApp) · grupo **PROJETOS** (fila: "Minha fila" para arquiteta, "Fila de demandas" para gestor; Projetos) · Google Drive · Administração. Título de grupo sem itens visíveis não aparece.
- Rotas novas: `/projetos`, `/projetos/$id`, `/fila`. A rota `/trabalho` deixa de existir. Módulos de acesso: `trabalho` sai; entram `projetos` e `fila`, ambos para os três papéis.
- Antes de commitar, `src/routeTree.gen.ts` deve conter `import type { getRouter } from './router.tsx'`.
- Banco de produção (`jpthihuwerepwnlsrxxv`): o SQL de teste roda em `begin … rollback` e não grava nada; **aplicar a migration, criar usuário de teste e dar push dependem do OK do Gabriel** (o controlador pergunta antes).
- Token da Management API: variável de ambiente do Windows `SUPABASE_ACCESS_TOKEN` (User), lida em PowerShell com `[Environment]::GetEnvironmentVariable('SUPABASE_ACCESS_TOKEN','User')`. Nunca imprimir.

## Review Focus

1. Arquiteta chama a API direto (sem a tela) para mudar prioridade, prazo, responsável ou concluir a própria demanda → o banco recusa. Testes T2, T3, T5 da Task 1.
2. Demanda sem nenhuma data, ou com só uma das duas → entra na posição certa da fila, sem quebrar a ordem. Teste em `ordenarFila` (Task 2).
3. "Cliente pediu ajuste" clicado duas vezes seguidas → a segunda chamada é recusada (o projeto já está em Estudo 3D) e a rodada sobe só uma vez. Teste T9 (Task 1); botão desabilitado enquanto a chamada roda (Task 5).
4. Arquiteta sem demandas abre a fila → vê "Nada na sua fila agora", nunca tela vazia. Task 4.
5. Responsável desativado com demanda aberta → continua aparecendo na fila do gestor com o nome, e o filtro por arquiteta inclui essa pessoa. `opcoesResponsavel` (Task 2).

---

### Task 1: Migration de projetos e demandas

**Files:**
- Create: `supabase/migrations/20261214000000_projetos_e_fila.sql`
- Create: `supabase/tests/projetos_e_fila.sql`
- Create: `scripts/sql-teste.mjs`
- Modify: `src/lib/types/database.ts` (regenerado)

**Interfaces:**
- Produces (banco):
  - enums `projeto_etapa`, `demanda_tipo`, `demanda_prioridade`, `demanda_status` (valores do Global Constraints); `project_status` e `task_status` são removidos.
  - `projects`: `etapa projeto_etapa not null default 'medicao_briefing'`, `rodada integer not null default 1 check (rodada >= 1)`, `caminho_rede text`; coluna `status` removida.
  - `tasks`: `tipo demanda_tipo not null default 'outro'`, `prioridade demanda_prioridade not null default 'normal'`, `data_revisao date`, `data_cliente date`, `observacao text`, `concluida_em timestamptz`, `status demanda_status not null default 'a_fazer'`; `project_id` e `assignee_id` `not null`; `prazo` removida (valor vai para `data_cliente`). `ordem` fica.
  - `public.registrar_ajuste_cliente(p_projeto uuid) returns integer` (a nova rodada), `security definer`, `search_path = ''`, execute só para `authenticated`.
- Produces (front): `src/lib/types/database.ts` com aliases `ProjetoEtapa`, `DemandaTipo`, `DemandaPrioridade`, `DemandaStatus` (no lugar de `ProjectStatus`, `TaskStatus`) e os mesmos `Project`, `Task`, `ProjectUpdate`, `Profile` etc.

- [ ] **Step 1: Escrever `scripts/sql-teste.mjs`**

`node scripts/sql-teste.mjs <arquivo.sql> [...]` concatena os arquivos, embrulha em `begin; … rollback;`, faz `POST https://api.supabase.com/v1/projects/jpthihuwerepwnlsrxxv/database/query` com `{ query }`, header `Authorization: Bearer ${process.env.SUPABASE_ACCESS_TOKEN}` e um `User-Agent`, e imprime só o status e a mensagem de erro (nunca o token). Sai com código 1 se a resposta não for 2xx. Rodar em PowerShell com `$env:SUPABASE_ACCESS_TOKEN = [Environment]::GetEnvironmentVariable('SUPABASE_ACCESS_TOKEN','User')`.

- [ ] **Step 2: Escrever os testes SQL em `supabase/tests/projetos_e_fila.sql`**

Roda depois da migration, na mesma transação. Prepara como `postgres`: três usuários em `auth.users` (o trigger `handle_new_user` cria os profiles; ajustar `role` para `arquiteta`, `arquiteta`, `admin`), um projeto em `com_cliente`, um em `render`, e demandas da arquiteta A (`a_fazer`), da B (`a_fazer`) e uma da A em `concluida`. Para agir como alguém: `set local role authenticated; set local request.jwt.claims = '{"sub":"<uuid>","role":"authenticated"}';` e `reset role` para voltar. Cada caso é um `do $$ … $$` que dá `raise exception 'FALHOU Tn: …'` quando o resultado não é o esperado (para casos de recusa: `begin … exception when others then null; end` e falha se não houve exceção).

- T1 A muda a própria demanda `a_fazer → fazendo`: passa.
- T2 A muda a própria demanda `fazendo → concluida`: recusado.
- T3 A muda `prioridade` (ou `data_cliente`, ou `assignee_id`) da própria demanda: recusado.
- T4 A atualiza a demanda de B: 0 linhas afetadas (`get diagnostics … row_count`).
- T5 A insere demanda: recusado.
- T6 Admin põe uma demanda em `concluida`: `concluida_em` preenchido; volta para `fazendo`: `concluida_em` nulo.
- T7 A edita `observacao` da própria demanda `concluida`: recusado.
- T8 Admin chama `registrar_ajuste_cliente` no projeto `com_cliente`: retorna 2, projeto fica `estudo_3d`, `rodada = 2`, existe 1 `project_updates` com texto `Ajuste do cliente: início da rodada 2`.
- T9 Admin chama de novo no mesmo projeto (agora `estudo_3d`): recusado, `rodada` continua 2.
- T10 A chama `registrar_ajuste_cliente`: recusado.
- T11 A lê todas as demandas (select conta as de A e de B): passa (fila da colega só leitura).

- [ ] **Step 3: Rodar os testes sem a migration para ver falhar**

Run: `node scripts/sql-teste.mjs supabase/tests/projetos_e_fila.sql`
Expected: erro (colunas/enum/função inexistentes).

- [ ] **Step 4: Escrever a migration**

Ordem dentro do arquivo: criar enums novos; `projects`: adicionar `etapa` preenchendo pelo mapa `briefing→medicao_briefing, em_andamento→estudo_3d, revisao→revisao_interna, entregue→entregue, pausado→pausado`, `rodada`, `caminho_rede`, remover `status`; `tasks`: apagar linhas com `project_id` ou `assignee_id` nulos, adicionar colunas, `data_cliente = prazo`, converter status (`concluido→concluida`, os outros iguais) para `demanda_status`, `concluida_em = updated_at` nas concluídas, remover `prazo`, `set not null`; `drop type project_status, task_status`.

Trigger `before update on tasks` → `public.guarda_demanda()` (`security definer`, `search_path = ''`):
- sempre: `concluida_em := now()` quando `new.status = 'concluida'` e `old.status <> 'concluida'`; `null` quando `new.status <> 'concluida'`.
- se `auth.uid()` não é nulo e não é gestor: recusar se `(to_jsonb(new) - array['status','observacao','updated_at','concluida_em']) <> (to_jsonb(old) - mesmo array)`; recusar transição de status fora das quatro permitidas; recusar mudança de `observacao` quando `old.status = 'concluida'`. Mensagens em pt-BR.

RLS de `tasks` (trocar `tasks_all`): select para `app_role() is not null`; insert e delete só gestor; update `using (has_role('{admin,marketing}') or assignee_id = auth.uid())` com o mesmo `with check`.

`registrar_ajuste_cliente`: recusa quem não é gestor; `select … for update` do projeto; recusa se não existe ou se `etapa` fora de `com_cliente, executivo, revisao_executivo, entregue`; atualiza `etapa = 'estudo_3d', rodada = rodada + 1`; insere `project_updates (project_id, autor_id, texto)` com `auth.uid()`; retorna a rodada nova. `revoke … from public, anon; grant … to authenticated`.

- [ ] **Step 5: Rodar os testes com a migration**

Run: `node scripts/sql-teste.mjs supabase/migrations/20261214000000_projetos_e_fila.sql supabase/tests/projetos_e_fila.sql`
Expected: 2xx, nenhum `FALHOU`. Nada fica gravado (rollback).

- [ ] **Step 6: Commit da migration e dos testes**

```bash
git add supabase/migrations/20261214000000_projetos_e_fila.sql supabase/tests/projetos_e_fila.sql scripts/sql-teste.mjs
git commit -m "Migration de projetos com etapas e fila de demandas"
```

- [ ] **Step 7: Aplicar em produção (só com o OK do Gabriel) e regenerar os tipos**

Aplicar: `POST …/database/query` com o conteúdo da migration (sem begin/rollback); conferir com `select count(*) from pg_proc where proname = 'registrar_ajuste_cliente'` = 1. Tipos: `GET https://api.supabase.com/v1/projects/jpthihuwerepwnlsrxxv/types/typescript?included_schemas=public`, gravar `types` em `src/lib/types/database.ts` e recolocar no fim o bloco de aliases, trocando `ProjectStatus`/`TaskStatus` por `ProjetoEtapa = Enums<"projeto_etapa">`, `DemandaTipo`, `DemandaPrioridade`, `DemandaStatus`.

- [ ] **Step 8: Commit dos tipos**

`npm run typecheck` vai falhar nas telas antigas; isso é esperado e fica para as Tasks 2-6.

```bash
git add src/lib/types/database.ts
git commit -m "Regenera tipos do banco"
```

---

### Task 2: Regras puras de projeto e fila

**Files:**
- Create: `src/lib/projetos.ts`
- Test: `src/lib/projetos.test.ts`
- Modify: `src/lib/constants.ts` (remove `PROJECT_STATUS`, `TASK_STATUS`, `TASK_PIPELINE`)

**Interfaces:**
- Consumes: tipos da Task 1.
- Produces (`src/lib/projetos.ts`):
  - `ETAPAS: ProjetoEtapa[]` (ordem do Global Constraints), `ETAPA_INFO: Record<ProjetoEtapa, { label: string; color: string }>`.
  - `ETAPAS_AJUSTE: ProjetoEtapa[]`; `podeAjustar(etapa: ProjetoEtapa): boolean`.
  - `TIPO_DEMANDA`, `PRIORIDADE`, `STATUS_DEMANDA`: `Record<…, { label: string; color: string }>`; `PRIORIDADES: DemandaPrioridade[]` = `["urgente","alta","normal"]`.
  - `type DemandaFila = Pick<Task, "id" | "status" | "prioridade" | "data_revisao" | "data_cliente" | "created_at" | "concluida_em" | "assignee_id">`.
  - `ordenarFila<D extends DemandaFila>(demandas: D[], hoje: Date): { abertas: D[]; emRevisao: D[]; concluidas: D[] }`.
  - `atrasada(d: DemandaFila, hoje: Date): boolean`.
  - `type Acao = { rotulo: string; para: DemandaStatus; pedeMotivo?: boolean }`.
  - `proximasAcoes(status: DemandaStatus, papel: "responsavel" | "gestor" | "leitor"): Acao[]`.
  - `opcoesResponsavel(equipe: Profile[], demandas: { assignee: Profile | null }[]): Profile[]` (equipe ativa ∪ responsáveis das demandas, sem repetir, por nome).

- [ ] **Step 1: Escrever os testes**

```ts
describe("ordenarFila", () => {
  const hoje = new Date(2026, 11, 14);
  it("prioridade vem antes da data", () => {
    // normal com data 15/12 e urgente sem data → urgente primeiro
  });
  it("dentro da prioridade, a data mais cedo entre revisão e cliente; sem data no fim", () => {
    // a: revisao 20/12 cliente 16/12 (16) · b: só revisao 18/12 · c: sem data → a, b, c
  });
  it("empate de data desempata por created_at", () => {});
  it("separa em_revisao e esconde concluídas com mais de 30 dias", () => {
    // concluida_em 2026-11-10 some; 2026-12-01 aparece; concluídas mais recentes primeiro
  });
});
describe("atrasada", () => {
  it("qualquer data antes de hoje e não concluída", () => {});
  it("concluída nunca está atrasada; hoje não é atraso", () => {});
});
describe("podeAjustar", () => {
  it("só com_cliente, executivo, revisao_executivo e entregue", () => {
    expect(ETAPAS.filter(podeAjustar)).toEqual(["com_cliente", "executivo", "revisao_executivo", "entregue"]);
  });
});
describe("proximasAcoes", () => {
  it("responsável", () => {
    expect(proximasAcoes("a_fazer", "responsavel").map((a) => a.para)).toEqual(["fazendo"]);
    expect(proximasAcoes("fazendo", "responsavel").map((a) => a.para)).toEqual(["em_revisao", "a_fazer"]);
    expect(proximasAcoes("em_revisao", "responsavel").map((a) => a.para)).toEqual(["fazendo"]);
    expect(proximasAcoes("concluida", "responsavel")).toEqual([]);
  });
  it("gestor revisa: OK conclui, Devolver volta para fazendo pedindo motivo", () => {
    expect(proximasAcoes("em_revisao", "gestor")).toEqual([
      { rotulo: "OK", para: "concluida" },
      { rotulo: "Devolver", para: "fazendo", pedeMotivo: true },
    ]);
  });
  it("leitor não tem ações", () => {
    expect(proximasAcoes("fazendo", "leitor")).toEqual([]);
  });
});
describe("opcoesResponsavel", () => {
  it("inclui responsável desativado que ainda tem demanda", () => {});
});
```

Rótulos de ação do responsável: `a_fazer→fazendo` "Começar"; `fazendo→em_revisao` "Enviar para revisão"; `fazendo→a_fazer` "Voltar para a fazer"; `em_revisao→fazendo` "Retomar". O gestor tem as mesmas de `a_fazer` e `fazendo` e, em `em_revisao`, só OK e Devolver.

- [ ] **Step 2: Rodar e ver falhar** — `npm run test -- projetos` → FAIL (módulo não existe).
- [ ] **Step 3: Implementar `src/lib/projetos.ts`** e tirar de `constants.ts` as constantes antigas de status.
- [ ] **Step 4: Rodar e ver passar** — `npm run test -- projetos` → PASS.
- [ ] **Step 5: Commit** — `git add src/lib/projetos.ts src/lib/projetos.test.ts src/lib/constants.ts && git commit -m "Regras da fila e das etapas do projeto"`

---

### Task 3: Acesso e menu em grupos

**Files:**
- Modify: `src/lib/acesso.ts`, `src/lib/acesso.test.ts`, `src/lib/guarda.test.ts`, `src/lib/constants.ts` (`NAV`, `NavItem`), `src/components/portal/Sidebar.tsx`
- Create: `src/lib/menu.ts`, `src/lib/menu.test.ts`

**Interfaces:**
- Produces:
  - `Modulo` sem `trabalho`, com `projetos` e `fila` (ambos `["admin","marketing","arquiteta"]`).
  - `NavItem` ganha `grupo?: "Comercial" | "Projetos"` e `labelPorPapel?: Partial<Record<UserRole, string>>`.
  - `NAV` na ordem do Global Constraints; fila: `{ to: "/fila", label: "Fila de demandas", labelPorPapel: { arquiteta: "Minha fila" }, grupo: "Projetos", modulo: "fila", icon: ListTodo }`; projetos: `{ to: "/projetos", label: "Projetos", grupo: "Projetos", modulo: "projetos", icon: KanbanSquare }`.
  - `montarMenu(nav: NavItem[], role: UserRole): { grupo: string | null; itens: (NavItem & { rotulo: string })[] }[]` em `src/lib/menu.ts`: filtra por `canAccess`, resolve o rótulo pelo papel e junta itens consecutivos do mesmo grupo; grupo vazio não aparece.

- [ ] **Step 1: Testes** — em `menu.test.ts`: arquiteta recebe `[null:Dashboard] [Projetos: Minha fila, Projetos] [null: Google Drive]`, sem "Comercial"; marketing recebe Comercial com 5 itens e "Fila de demandas"; admin termina com Administração. Em `acesso.test.ts` e `guarda.test.ts`: trocar `trabalho` por `projetos`/`fila`.
- [ ] **Step 2: Rodar e ver falhar** — `npm run test -- menu acesso guarda` → FAIL.
- [ ] **Step 3: Implementar** `acesso.ts`, `NAV`, `montarMenu`; `Sidebar` renderiza os grupos com título pequeno em caixa alta (`text-[11px] uppercase tracking-wide text-muted-foreground`, como o rodapé da sidebar). O cast de `to` no `Sidebar` continua até as rotas existirem.
- [ ] **Step 4: Rodar e ver passar** — `npm run test` → PASS.
- [ ] **Step 5: Commit** — `git commit -m "Menu em grupos Comercial e Projetos"` com os arquivos acima.

---

### Task 4: Componentes de demanda e página da fila

**Files:**
- Create: `src/components/projetos/demandas.ts` (queries e mutações), `src/components/projetos/DemandaModal.tsx`, `src/components/projetos/DemandaLinha.tsx`, `src/components/projetos/ObservacaoModal.tsx`, `src/routes/_authenticated/fila.tsx`
- Move: `src/components/trabalho/*` → `src/components/projetos/*` (sem mudar conteúdo; `TasksBoard.tsx` é apagado na Task 5)

**Interfaces:**
- Consumes: `ordenarFila`, `proximasAcoes`, `atrasada`, `opcoesResponsavel`, labels da Task 2; `useEquipe`, `Modal`, `StatusBadge`, `Avatar`, `PageHeader`, `Carregando`.
- Produces:
  - `type DemandaCompleta = Task & { assignee: Profile | null; projeto: Pick<Project, "id" | "nome" | "etapa" | "rodada"> | null }`; `SELECT_DEMANDA = "*, assignee:profiles!tasks_assignee_id_fkey(*), projeto:projects!tasks_project_id_fkey(id, nome, etapa, rodada)"`.
  - `chavesDemanda(projectId?: string)`: `[["fila"], ["demandas", projectId] | ["demandas"], ["dashboard-demandas"]]`.
  - `useMudarStatus()`: mutação `{ id, para, motivo? }`; com motivo grava `observacao = "Devolvida: " + motivo` junto.
  - `<DemandaModal aberto onFechar demanda? projetoFixo? projetos equipe />` (só gestor abre): campos projeto (select, travado se `projetoFixo`), tipo, título, descrição, responsável (obrigatório), prioridade, data para revisão interna, data para o cliente, e status quando editando; botão Excluir quando editando.
  - `<DemandaLinha demanda papel mostrarProjeto onEditar? />`: projeto (link para `/projetos/$id`, quando `mostrarProjeto`), tipo, título, responsável, prioridade, as duas datas (vermelho se `atrasada`), status e os botões de `proximasAcoes`; "Devolver" abre um campo de motivo obrigatório; a observação aparece abaixo do título, com lápis para o responsável (se não concluída) e o gestor.
  - `papel` da linha: `"gestor"` se `canEditarProjeto(role)`, `"responsavel"` se `assignee_id === user.id`, senão `"leitor"`.

- [ ] **Step 1: Página `/fila`** — `beforeLoad: exigirModulo("fila")`. Busca todas as demandas com `SELECT_DEMANDA`. Seletor de pessoa: para arquiteta começa nela mesma; para gestor começa em "Todas"; opções de `opcoesResponsavel`. Seções: abertas, "Aguardando revisão", "Concluídas (30 dias)" recolhida. Gestor tem o botão "Nova demanda". Fila vazia para a pessoa escolhida: "Nada na sua fila agora" (arquiteta vendo a própria) ou "Nenhuma demanda para esta pessoa".
- [ ] **Step 2: Conferir** — `npm run typecheck` sem erros nos arquivos novos (as telas antigas de `/trabalho` ainda podem acusar até a Task 5); `npm run test` → PASS.
- [ ] **Step 3: Commit** — `git commit -m "Fila de demandas"` com os arquivos novos, a pasta movida e `src/routeTree.gen.ts` (conferir a linha do import do router).

---

### Task 5: Páginas de projeto

**Files:**
- Create: `src/routes/_authenticated/projetos.index.tsx`, `src/routes/_authenticated/projetos.$id.tsx`, `src/components/projetos/TrilhaEtapas.tsx`
- Delete: `src/routes/_authenticated/trabalho.index.tsx`, `src/routes/_authenticated/trabalho.$id.tsx`, `src/components/projetos/TasksBoard.tsx`
- Modify: `src/components/projetos/ProjectModal.tsx`, `ProjectsView.tsx`, `ProjectHeaderActions.tsx`, `src/routes/_authenticated/drive.tsx` (link "Área de trabalho" → "Projetos", `/projetos`)

**Interfaces:**
- Consumes: `ETAPAS`, `ETAPA_INFO`, `podeAjustar` (Task 2); `DemandaLinha`, `DemandaModal`, `SELECT_DEMANDA`, `chavesDemanda` (Task 4); `chavesProjeto` (já existe).
- Produces: `<TrilhaEtapas etapa />` mostra as nove etapas do ciclo em linha com a atual destacada (terracota) e as anteriores em navy; `pausado` aparece como selo ao lado, não na trilha.

- [ ] **Step 1: Lista `/projetos`** — `exigirModulo("projetos")`, título "Projetos". `ProjectsView` mostra etapa (`ETAPA_INFO`), "Rodada N" quando `rodada > 1`, cliente, data de entrega e um filtro por etapa ("Todas" + `ETAPAS`).
- [ ] **Step 2: `ProjectModal`** — select "Etapa" no lugar de "Status" (padrão `medicao_briefing`), campo texto "Caminho na rede" (`caminho_rede`, sem validação de URL). Os demais campos ficam.
- [ ] **Step 3: Detalhe `/projetos/$id`** — mesmo conteúdo de hoje (capa, Drive, histórico de atualizações com imagens) mais: `TrilhaEtapas`; "Caminho na rede" com botão copiar; para gestor, select de etapa que salva direto (`update projects set etapa`) e botão "Cliente pediu ajuste" habilitado só se `podeAjustar(etapa)`, que chama `supabase.rpc("registrar_ajuste_cliente", { p_projeto: id })` com confirmação ("Volta o projeto para Estudo 3D e abre a rodada N+1"), fica desabilitado enquanto a chamada roda e, ao terminar, invalida projeto e atualizações e mostra toast "Rodada N aberta". Seção "Demandas" com `DemandaLinha` (`mostrarProjeto=false`) e, para gestor, "Nova demanda" com `projetoFixo`.
- [ ] **Step 4: Conferir** — `npm run typecheck` → sem erros fora do dashboard (`index.tsx` fica para a Task 6); `npm run test` → PASS.
- [ ] **Step 5: Commit** — `git commit -m "Páginas de projeto com etapas e ajuste do cliente"` (incluir `routeTree.gen.ts` conferido).

---

### Task 6: Dashboard

**Files:**
- Modify: `src/lib/metricas.ts`, `src/lib/metricas.test.ts`, `src/routes/_authenticated/index.tsx`

**Interfaces:**
- Produces: `resumoDashboard` com `ProjetoMin = Pick<Project, "etapa" | "data_entrega" | "nome" | "id">`: `projetosAtivos` conta etapas fora de `entregue` e `pausado`; `proximasEntregas` ignora as mesmas duas. `resumoMinhasDemandas(demandas: DemandaFila[], userId: string, hoje: Date): { abertas: number; atrasadas: number }` (abertas = não concluídas da pessoa).

- [ ] **Step 1: Testes** em `metricas.test.ts`: projeto `pausado` não conta como ativo nem como próxima entrega; `resumoMinhasDemandas` conta só as da pessoa e só as não concluídas, e atrasadas por `atrasada`.
- [ ] **Step 2: Rodar e ver falhar** — `npm run test -- metricas` → FAIL.
- [ ] **Step 3: Implementar** e, no dashboard, trocar `status`/`PROJECT_STATUS` por `etapa`/`ETAPA_INFO`, link `/projetos/$id`, e para papel `arquiteta` um cartão "Minhas demandas abertas" (número; "N atrasadas" em vermelho quando > 0) que leva a `/fila`.
- [ ] **Step 4: Conferir tudo** — `npm run test` → PASS; `npm run typecheck` → sem erros; em PowerShell `$env:VITE_BASE_PATH='/assiscarrer_portal/'; npm run build` → build ok.
- [ ] **Step 5: Commit** — `git commit -m "Dashboard com etapas e demandas da arquiteta"`.

---

### Task 7: Documentação e conferência logada

**Files:**
- Modify: `CLAUDE.md` (papéis: arquiteta → "Projetos e fila"; tabelas e regra da demanda; rota `/trabalho` substituída; `scripts/sql-teste.mjs` em Comandos)

- [ ] **Step 1: Atualizar `CLAUDE.md`** e commitar (`git commit -m "Documenta projetos e fila"`).
- [ ] **Step 2: Conferência logada em localhost:3123 (só com o OK do Gabriel para criar usuários de teste)** — um admin e uma arquiteta temporários (domínio `@assiscarrer.test`), senhas geradas e não mostradas no chat. Roteiro:
  - como arquiteta, o menu mostra só Dashboard, PROJETOS (Minha fila, Projetos) e Google Drive;
  - como admin: criar projeto, demanda para a arquiteta, mover etapa até Com o cliente, "Cliente pediu ajuste" → Estudo 3D, Rodada 2, atualização no histórico;
  - como arquiteta: Começar → Enviar para revisão; editar a observação; não ver "Nova demanda" nem botões de prioridade;
  - como admin: Devolver com motivo → Fazendo com "Devolvida: …"; depois OK → Concluída na seção recolhida;
  - dashboard da arquiteta com "Minhas demandas abertas".
- [ ] **Step 3: Limpeza** — apagar dados e usuários de teste (imagens pela Storage API, se houver) e conferir contagens zeradas, como em 12/12.
- [ ] **Step 4: Push (só com o OK do Gabriel)** — `git push`; conferir o workflow do Pages verde e `/assiscarrer_portal/projetos` respondendo.
