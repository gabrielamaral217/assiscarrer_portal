// Ponto único de import das Edge Functions do portal.
export { admin, autenticar, ErroHttp, type ClientePortal, type Contexto } from "./contexto.ts";
export { servir, type Acao } from "./roteador.ts";
export { exigirPapel } from "./permissoes.ts";
export { accessToken, chamarGoogle, trocarRefresh } from "./google.ts";
