# Google Drive por pessoa, direto do navegador (desenho curto)

Substitui `2026-12-14-drive-conexao-design.md` (conexão única do escritório).

## Por quê
O Gabriel quer o Drive como produto da Profix: cada pessoa conecta a própria conta só
autorizando no login do Google, sem passar por Administração e sem tocar em Google Cloud.
O app OAuth fica no projeto de Cloud da Profix (Externo), criado uma vez pela Profix.

## Decisões (do Gabriel)
- App no Cloud da Profix, tipo Externo.
- Permissão `drive.readonly`, usada **só no navegador**: o token nunca passa pelo servidor do
  portal. Assim o app precisa só da verificação gratuita do Google (para passar de 100 usuários
  e tirar o aviso de "app não verificado"); a auditoria paga vale para quem guarda ou transmite
  dados de escopo restrito pelo servidor.
- Descartado: `drive.file` + seletor (escolher pasta não libera o conteúdo); conexão única do
  escritório (guarda refresh token no servidor: puxaria a auditoria).

## Como funciona
- Google Identity Services (token client) no front, com `VITE_GOOGLE_CLIENT_ID` (público).
- Tela **Google Drive**, todos os papéis: "Conectar meu Google Drive" abre o popup do Google.
  O access token (~1 h) fica só na memória da aba. O portal lembra no `localStorage` que a pessoa
  já conectou (sem token) e, quando o token vence, mostra "Continuar no Drive", que renova com
  um clique (o popup fecha sozinho se a autorização continua valendo). Desconectar revoga o token.
- Navegação pelo Drive da pessoa: início com "Pastas dos projetos" (links salvos nos projetos,
  agora abertos dentro do portal), "Meu Drive" e drives compartilhados; trilha de pastas pela
  própria navegação; listagem com paginação; arquivo abre no Google.
- Cada um vê só o que a própria conta enxerga no Google.
- A conexão do escritório sai: cartão em Administração, ações da function `drive`, function
  `drive-retorno` e tabelas `google_conexao*` (vazias). A function `drive` inteira deixa de
  existir; o Analytics não muda.

## O que fica com a Profix/Gabriel
- No projeto de Cloud da Profix: API do Drive ativa, tela de consentimento Externa com o escopo
  `drive.readonly`, cliente OAuth "Aplicativo da Web" com origens JavaScript
  `https://gabrielamaral217.github.io` e `http://localhost:3123` (não precisa de URI de retorno
  nem de secret). O ID do cliente vai para a variable `VITE_GOOGLE_CLIENT_ID` do GitHub.
- Até a verificação: aviso de "app não verificado" e até 100 usuários no projeto.

## Limites aceitos
- Uma vez por sessão longa o Google pode pedir um clique para renovar.
- Navegador bloqueando popup: o botão abre o popup a partir do clique, então não é bloqueado.
