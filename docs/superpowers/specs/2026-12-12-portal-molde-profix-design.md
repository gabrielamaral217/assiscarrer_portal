# Portal Assis Carrer no molde do portal da Profix — desenho

Rascunho de 12/12/2026, aguardando aprovação do Gabriel.

## Por quê
O Gabriel quer o portal da Assis Carrer com a mesma estrutura do portal interno da
Profix: **só GitHub + Supabase**, sem servidor de aplicação nem Vercel. O portal atual é
Next.js 16 com server actions e telas montadas no servidor, então não roda no GitHub
Pages. A decisão (12/12) foi **refazer no molde da Profix**, em vez de adaptar o Next.

O portal serve para centralizar processos, dados e tarefas do escritório (leads,
propostas, projetos, demandas, relatórios de marketing), para uma equipe pequena:
admin, marketing e arquitetas.

## Objetivos
- Mesmas funções do portal atual (inventário abaixo), com a mesma cara (cores e fontes
  da marca), servido pelo GitHub Pages.
- Mesma arquitetura do `profixlab_portal_interno`, para o Gabriel manter os dois do
  mesmo jeito: TanStack Start em modo SPA + Vite, shadcn/ui, react-query, Edge Functions
  por domínio com o roteador `POST { acao, dados }` e contratos compartilhados,
  workflows `pages.yml` e `functions.yml`.
- Deploy automático a cada push na `main`.

## Fora do escopo (agora)
- Funções novas além das que existem hoje (cresce depois, em cima da base nova).
- WhatsApp continua como tela "em breve", como hoje.
- Preencher as credenciais Google (GA4/Ads/Drive): a estrutura fica pronta e a tela
  mostra "não configurado" até existirem.
- Domínio próprio (o domínio do site está na Wix com transferência planejada).

## Anti-objetivos
- Nada de segredo no front. Chave service role e credenciais Google só nas Edge
  Functions (secrets do Supabase).
- Não afrouxar o RLS testado em 12/12: ele continua sendo a fronteira de segurança.

## Abordagens consideradas
1. **Refazer no molde Profix (escolhida pelo Gabriel).** Estrutura idêntica à da Profix.
   Custa reescrever ~3.000 linhas de telas, que são simples.
2. Adaptar o Next para export estático. Menos trabalho, mas fica com uma base diferente
   da Profix, que é o que o Gabriel quer evitar.
3. Manter o Next e publicar na Vercel. Descartado: o Gabriel não quer outra plataforma.

## Arquitetura
- **Front:** TanStack Start com `spa: { enabled: true }`, Vite, Tailwind v4, shadcn/ui,
  lucide, react-query, recharts (gráficos do analytics, já usado hoje). Build gera
  `dist/client`; o workflow copia `_shell.html` para `index.html` e `404.html` e cria
  `.nojekyll`. `VITE_BASE_PATH` = `/assiscarrer_portal/` enquanto não houver domínio.
- **Login:** e-mail e senha no Supabase Auth, como hoje (cadastro público desligado,
  usuários criados pelo admin). Rota `/_authenticated` com `beforeLoad` que exige sessão
  e carrega o profile; papel controla menu e rotas pela mesma `ACCESS_MATRIX`.
- **Dados:** o front lê e grava direto nas tabelas pelo cliente do Supabase com a chave
  pública; quem decide o acesso é o RLS. *Diferença consciente em relação à Profix*, que
  passa quase tudo por Edge Function porque herdou as server functions do Lovable. Aqui
  as regras já estão no banco e testadas, e CRUD por Edge Function seria código a mais
  sem ganho de segurança.
- **Edge Functions** (roteador da Profix, contratos em `supabase/functions/_shared/contratos`
  importados pelo front via alias `@contratos/*`):
  - `analytics` — ações `ga4Overview`, `adsOverview` (só admin/marketing).
  - `drive` — ação `listarArquivos` (todos os papéis).
  - Credenciais Google em secrets do Supabase (`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`,
    `GOOGLE_REFRESH_TOKEN`, `GA4_PROPERTY_ID`, `GOOGLE_ADS_*`). Sem elas a ação responde
    `{ configurado: false }`.
  - Relatório de marketing: a geração passa a ser ação `gerarRelatorio` na `analytics`
    (junta leads do período + totais do GA4 e grava em `reports`).
- **Admin de usuários:** continua pelas RPCs `admin_create_user` / `admin_set_password`
  (já exigem admin no banco).
- **Upload de imagens:** direto no Storage pelo cliente (buckets `project-images`,
  `avatars`), como hoje.
- **CI:** `pages.yml` (vars `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`) e
  `functions.yml` (secret `SUPABASE_ACCESS_TOKEN`, var `SUPABASE_PROJECT_REF`, `deno check`
  antes do deploy). Auth do Supabase: Site URL e Redirect URLs com o endereço do Pages.
  `PORTAL_ORIGIN` nas Edge Functions com Pages + localhost.

## Telas (inventário do portal atual, a reproduzir)
| Rota nova | Quem acessa | O que faz |
|---|---|---|
| `/login` | público | e-mail e senha |
| `/` Dashboard | todos | contagem de leads, em aberto, pipeline estimado, projetos ativos, próximas entregas, funil por status |
| `/crm` | admin, marketing | quadro de leads por status, criar/editar/mover/excluir |
| `/propostas` | admin, marketing | lista, criar/editar/excluir, status |
| `/propostas/$id` | admin, marketing | documento da proposta para imprimir/PDF pelo navegador |
| `/analytics` | admin, marketing | GA4 + Google Ads (via Edge Function) |
| `/relatorios` | admin, marketing | gerar por período, listar, excluir |
| `/relatorios/$id` | admin, marketing | relatório para imprimir |
| `/whatsapp` | admin, marketing | tela "em breve" |
| `/trabalho` | todos (escrita de projeto: admin, marketing) | lista de projetos, criar/editar |
| `/trabalho/$id` | todos | atualizações com imagens, quadro de demandas |
| `/drive` | todos | pastas dos projetos + navegador do Drive (via Edge Function) |
| `/admin` | admin | usuários, papel, ativo, redefinir senha; minha senha |

Rotas com `$id` funcionam no Pages pelo `404.html` (o router lê a URL), como na Profix.

## Repositório
Mesmo repo `gabrielamaral217/assiscarrer_portal` (público), numa branch. O app Next sai
inteiro e entra a base nova; `supabase/migrations` e os docs ficam. Merge na `main` só
depois de conferido localmente e no Pages.

## Respostas da revisão (builder check)
- **Corte do Next:** o portal Next nunca foi usado pela equipe (o Supabase antigo sumiu e o
  novo não tem usuários além do admin), então não há transição a fazer. Configurar Site URL
  e Redirect URLs do Auth com o endereço do Pages não quebra nada.
- **Teste no Pages antes do merge** *(decisão do agente)*: conferir tudo localmente pelo
  build estático (mesmo `_shell.html` → `index.html`/`404.html`, servido com `base`) e
  aceitar que a primeira execução no Pages acontece depois do merge. Se algo quebrar no
  Pages, corrige-se na `main` ou reverte-se o merge.
- **Google sem SDK Node:** as Edge Functions chamam as APIs REST direto (GA4 Data API
  `runReport`, Google Ads REST `googleAds:search`, Drive v3 `files.list`), com troca do
  refresh token por access token. Já existem credenciais da Assis Carrer em uso pelo Gabriel
  (GA4 property 538797588, Ads 3467646872 com login_customer_id próprio, client OAuth em
  `~/.assiscarrer`), então GA4 e Ads podem ser testados de verdade. Gravar esses valores
  como secrets no Supabase precisa do OK do Gabriel na hora. O refresh token atual não tem
  escopo do Drive: o Drive fica para quando um login com `drive.readonly` for feito.
- **Período do relatório** *(decisão do agente)*: o GA4 passa a seguir o período escolhido
  (hoje ele ignora e usa sempre os últimos 28 dias, o que dá números que não batem com os
  leads). `ga4Overview` recebe `inicio` e `fim`.
- **Drive (decisão do Gabriel, 12/12):** navegação presa a uma pasta raiz. A raiz vem do
  secret `DRIVE_ROOT_FOLDER_ID`; `listarArquivos` recebe `folderId` opcional (padrão = raiz)
  e só aceita pastas descendentes da raiz (a função sobe pelos `parents` até achar a raiz
  ou recusa com 403). A pasta concreta é escolhida pelo Gabriel quando o Drive for ligado;
  sem o secret a ação responde `{ configurado: false }`. O link de pasta por projeto
  (`drive_folder_url`) continua sendo só um link.

## Decisões deixadas para quem constrói
- Divisão interna de componentes, uso de react-query por tela, formulários (o portal da
  Profix usa react-hook-form + zod).
- Quais componentes shadcn trazer (só os usados).
- Ajustes de layout dentro da identidade atual.
