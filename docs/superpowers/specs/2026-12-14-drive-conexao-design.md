# Conectar o Google Drive pelo portal (desenho curto)

> **Substituído** por `2026-12-14-drive-por-pessoa-design.md` (Drive por pessoa, no navegador).

## Por quê
Hoje o Drive do portal só funciona com três secrets gravados à mão nas Edge Functions
(`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REFRESH_TOKEN`) mais `DRIVE_ROOT_FOLDER_ID`.
Gerar o refresh token e achar o id da pasta é trabalho técnico que o escritório não consegue
fazer sozinho. O Gabriel quer um "login que autoriza": o admin clica, entra no Google e pronto.

## Objetivo
- Admin conecta a conta Google do escritório por um botão em Administração.
- Admin escolhe a pasta raiz navegando pelas pastas dessa conta.
- Todos os papéis continuam vendo o Drive pela conta conectada, como hoje.
- Admin vê qual conta está conectada, troca a pasta e desconecta.

## Fora do escopo
- Login individual por pessoa (opção 1, descartada pelo Gabriel).
- Analytics/Ads pela mesma conexão (pode vir depois, com mais escopos).
- Escrever no Drive. A permissão é só leitura.

## Anti-objetivos
- O refresh token nunca chega ao navegador, nem do admin, nem em log.
- Nenhum secret novo além do app OAuth (id + senha do app), que o Gabriel grava ele mesmo.

## Abordagens consideradas
1. **Cada pessoa conecta o próprio Google** (token no navegador). Sem secret, mas cada um vê
   só o que é seu e a autorização vence em ~1 h. Descartada pelo Gabriel.
2. **Escritório conecta uma vez (escolhida).** Fluxo OAuth com retorno numa Edge Function;
   o refresh token fica numa tabela que só o service role lê.
3. Login do portal com Google (Supabase Auth) usando o provider token: trocaria o login de
   todos e o Supabase não renova o provider token. Descartada.

## Como funciona
- **Tabela `google_conexao`** (uma linha, id `'drive'`): `refresh_token`, `email`,
  `conectado_por`, `conectado_em`, `pasta_raiz_id`, `pasta_raiz_nome`. RLS ligado e
  nenhuma policy: só o service role lê/grava.
- **Tabela `google_conexao_estado`**: `estado` (aleatório), `user_id`, `voltar` (URL do portal),
  `expira_em` (10 min). Protege o retorno contra CSRF; uso único.
- **Function `drive`** (já existe, exige sessão) ganha ações, todas só admin, menos a listagem:
  - `iniciarConexao({ voltar })` → grava o estado e devolve a URL de autorização do Google
    (escopos `drive.readonly`, `openid`, `email`; `access_type=offline`, `prompt=consent`).
    `voltar` precisa começar por uma origem de `PORTAL_ORIGIN`.
  - `statusConexao()` → `{ conectado, email, conectadoEm, pasta }` (nunca o token).
  - `listarPastas({ folderId? })` → subpastas para escolher a raiz; sem `folderId`, as pastas
    do "Meu Drive" e os drives compartilhados.
  - `definirRaiz({ folderId })` → grava id e nome da pasta.
  - `desconectar()` → revoga no Google (melhor esforço) e apaga a linha.
  - `listarArquivos` passa a usar a conexão do portal; sem ela, cai nos secrets de hoje
    (`GOOGLE_REFRESH_TOKEN` + `DRIVE_ROOT_FOLDER_ID`).
- **Function nova `drive-retorno`** (`verify_jwt = false`, GET): recebe `code` e `state`,
  confere o estado (existe, não venceu, apaga), troca o code pelos tokens, confere que o
  usuário do estado ainda é admin ativo, grava a conexão e redireciona para
  `voltar?drive=conectado` (ou `?drive=erro`). Endereço de retorno para cadastrar no Google:
  `https://jpthihuwerepwnlsrxxv.supabase.co/functions/v1/drive-retorno`.
- **Analytics** continua só com os secrets: o token do Drive não tem escopo de GA4/Ads.
- **Tela**: cartão "Google Drive" em Administração com Conectar / conta conectada / pasta raiz /
  Trocar pasta / Desconectar, e um seletor de pasta (navega por subpastas, botão "Usar esta
  pasta"). Na tela do Drive, sem conexão, o cartão de "conecte" aponta o admin para Administração.

## O que fica com o Gabriel (uma vez)
- No Google Cloud: projeto, API do Drive ativada, tela de consentimento e um cliente OAuth
  "Aplicativo da Web" com o endereço de retorno acima. Com contas Gmail comuns, publicar o app
  ("Em produção") para o refresh token não vencer em 7 dias; o aviso de "app não verificado"
  aparece só para quem conecta.
- Gravar `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET` com `supabase secrets set` (o agente não vê).

## Decisões minhas (o Gabriel pode corrigir)
- Escopo só leitura (`drive.readonly`).
- Retorno numa function separada para não abrir o `verify_jwt` da `drive`.
- A conexão do portal tem prioridade sobre os secrets antigos.
