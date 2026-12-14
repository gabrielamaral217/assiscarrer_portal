# Conectar o Google Drive ao portal

É feito uma vez só. Depois disso, trocar de conta ou de pasta é feito em Administração.

## 1. Criar o app no Google Cloud (uns 5 minutos)

Use a conta Google do escritório, a mesma que enxerga as pastas de projeto.

1. Abra https://console.cloud.google.com e crie um projeto (ex.: "Portal Assis Carrer").
2. **Ative a API do Drive:** menu ☰ → APIs e serviços → Biblioteca → procure
   "Google Drive API" → Ativar.
3. **Tela de consentimento:** APIs e serviços → Tela de consentimento OAuth (ou
   "Google Auth Platform" → Branding):
   - Tipo de usuário: **Externo** (se o escritório usar Google Workspace, pode escolher
     **Interno** e pular o passo de publicar).
   - Nome do app: "Portal Assis Carrer"; e-mails de suporte e de contato: o do escritório.
   - Escopos (Data Access): adicione `.../auth/drive.readonly`.
   - **Público → Publicar app** ("Em produção"). Em modo de teste o Google derruba a
     conexão a cada 7 dias. O aviso de "app não verificado" aparece só para quem conecta;
     clique em "Avançado → Acessar Portal Assis Carrer".
4. **Credenciais:** APIs e serviços → Credenciais → Criar credenciais → ID do cliente OAuth:
   - Tipo: **Aplicativo da Web**.
   - URIs de redirecionamento autorizados, exatamente:
     `https://jpthihuwerepwnlsrxxv.supabase.co/functions/v1/drive-retorno`
   - Criar. Anote o **ID do cliente** e a **chave secreta do cliente** (não mande por chat).

> **Analytics/Ads:** eles usam o mesmo app do Google (`GOOGLE_CLIENT_ID`). Se um dia o
> `GOOGLE_REFRESH_TOKEN` deles já estiver gravado, não crie um app novo: use o mesmo, porque o
> token só vale para o app que o gerou. E, se for a mesma conta Google, remover o acesso do portal
> em myaccount.google.com/permissions derruba os dois.

## 2. Gravar no Supabase

No PowerShell, na pasta do portal, com o Supabase CLI logado:

```powershell
npx supabase secrets set GOOGLE_CLIENT_ID=cole-o-id --project-ref jpthihuwerepwnlsrxxv
```

```powershell
npx supabase secrets set GOOGLE_CLIENT_SECRET=cole-a-chave --project-ref jpthihuwerepwnlsrxxv
```

Ou pelo painel: Supabase → Edge Functions → Secrets → Add new secret.

## 3. Conectar no portal

1. Entre como admin → **Administração** → cartão **Google Drive** → **Conectar Google Drive**.
2. Faça login com a conta do escritório e aceite.
3. De volta ao portal, clique em **Escolher pasta**, entre na pasta que reúne os projetos e
   clique em **Usar esta pasta**.

Pronto: a tela **Google Drive** do portal passa a mostrar essa pasta para toda a equipe.

## Se der errado

- "Falta configurar o app do Google": os dois secrets do passo 2 não estão gravados.
- "O Google não liberou o acesso contínuo": remova o acesso do portal em
  https://myaccount.google.com/permissions e conecte de novo.
- "Reconecte o Google Drive em Administração": a autorização foi revogada ou venceu
  (app ainda em modo de teste). Publique o app (passo 1.3) e conecte de novo.
- "Endereço de retorno inválido": o secret `PORTAL_ORIGIN` precisa ter a origem do portal
  sem caminho (`https://gabrielamaral217.github.io`).
- Erro `redirect_uri_mismatch` na tela do Google: o URI do passo 1.4 não está idêntico.
