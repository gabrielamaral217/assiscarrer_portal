# Google Drive no portal: app OAuth da Profix

Cada pessoa conecta o próprio Google Drive na tela **Google Drive** do portal e navega com as
próprias permissões. O portal só lê, e a conversa com o Google acontece no navegador: o token
fica na aba e nunca passa pelo servidor do portal.

Quem prepara isso é a Profix, uma vez, no projeto de Cloud dela. Ninguém do escritório
precisa mexer no Google Cloud.

## Estado (14/12/2026)

Feito no projeto **Profix Integracoes** (`profix-integracoes-9866`): API do Drive ativa, app
"Portal Profix" Externo com `drive.readonly`, página inicial www.profixlab.com.br, domínio
autorizado profixlab.com.br, cliente Web "Portal Assis Carrer (Drive)" e variable no GitHub.
O app está em **Testando**: só entram os usuários de teste (Público-alvo → Add users). Para
publicar, o Google exige o link de uma política de privacidade pública, que o site da Profix
ainda não tem.

## 1. No Google Cloud da Profix

1. Abra https://console.cloud.google.com no projeto da Profix (ou crie um, ex.: "Profix Portais").
2. **Ative a API do Drive:** APIs e serviços → Biblioteca → "Google Drive API" → Ativar.
3. **Tela de consentimento** (Google Auth Platform):
   - Branding: nome do app (ex.: "Portal Profix"), e-mail de suporte, logotipo opcional.
   - Público: **Externo**. Os usuários da Assis Carrer são de fora da organização da Profix.
   - Data Access: adicione o escopo `https://www.googleapis.com/auth/drive.readonly`.
   - Público → **Publicar app** ("Em produção").
4. **Credenciais** → Criar credenciais → ID do cliente OAuth:
   - Tipo: **Aplicativo da Web**.
   - Origens JavaScript autorizadas:
     `https://gabrielamaral217.github.io` e `http://localhost:3123`.
   - URIs de redirecionamento: nenhum (o login é por popup).
   - Criar e copiar só o **ID do cliente**. O portal não usa a chave secreta.

## 2. No GitHub do portal

Settings → Secrets and variables → Actions → **Variables** → New variable:
`VITE_GOOGLE_CLIENT_ID` = o ID do cliente. O ID é público por natureza (vai no navegador),
então pode ser variable, não secret. Depois rode o workflow do Pages de novo (ou faça um push).

Para testar localmente, ponha a mesma linha no `.env.local`.

## 3. Verificação do Google

- **Sem verificação** (dá para começar já): quem conecta vê o aviso "O Google não verificou
  este app" e clica em "Avançado → Acessar". Limite de **100 usuários** no projeto inteiro
  da Profix, somando todos os clientes.
- **Com verificação** (para vender a outros escritórios): o Google pede página inicial e política
  de privacidade num domínio verificado da Profix, e um vídeo mostrando o uso do escopo. Como o
  portal acessa o Drive só no navegador, sem guardar nem transmitir dados pelo servidor, a
  avaliação de segurança paga não se aplica.

## Se der errado

- "O Google Drive ainda não foi habilitado no portal": falta a variable do passo 2, ou o
  Pages não foi publicado depois dela.
- Erro `origin_mismatch` no popup: a origem do passo 1.4 não está idêntica (sem barra no fim).
- "A janela do Google foi fechada": a pessoa fechou o popup; é só clicar de novo.
- Popup não abre: o navegador está bloqueando popups do portal.
- "Você não tem acesso a esta pasta": a conta Google da pessoa não tem acesso; peça no Google.
