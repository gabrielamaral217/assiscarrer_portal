import type {
  DefinirRaizEntrada,
  DefinirRaizSaida,
  IniciarConexaoEntrada,
  IniciarConexaoSaida,
  ListarArquivosEntrada,
  ListarArquivosSaida,
  ListarPastasEntrada,
  ListarPastasSaida,
  StatusConexaoSaida,
} from "@contratos/drive";
import { dominio } from "./rpc";

const api = dominio("drive");

export const listarArquivos = (dados: ListarArquivosEntrada = {}) =>
  api<ListarArquivosSaida, ListarArquivosEntrada>("listarArquivos", dados);

// --- Conexão pelo portal (só admin) ---
export const statusConexao = () => api<StatusConexaoSaida>("statusConexao");
export const iniciarConexao = (dados: IniciarConexaoEntrada) =>
  api<IniciarConexaoSaida, IniciarConexaoEntrada>("iniciarConexao", dados);
export const listarPastas = (dados: ListarPastasEntrada = {}) =>
  api<ListarPastasSaida, ListarPastasEntrada>("listarPastas", dados);
export const definirRaiz = (dados: DefinirRaizEntrada) =>
  api<DefinirRaizSaida, DefinirRaizEntrada>("definirRaiz", dados);
export const desconectarDrive = () => api<{ ok: true }>("desconectar");

/** Texto do aviso depois que o Google devolve o admin ao portal (`?drive=&motivo=`). */
export function mensagemRetorno(
  drive: string | null,
  motivo: string | null,
): { tipo: "sucesso" | "erro"; texto: string } | null {
  if (drive === "conectado")
    return { tipo: "sucesso", texto: "Google Drive conectado. Agora escolha a pasta raiz." };
  if (drive !== "erro") return null;
  const textos: Record<string, string> = {
    negado: "A autorização foi cancelada no Google.",
    sem_permissao: "Só um administrador pode conectar o Drive.",
    sem_refresh:
      "O Google não liberou o acesso contínuo. Remova o acesso do portal em myaccount.google.com/permissions e conecte de novo.",
  };
  return { tipo: "erro", texto: textos[motivo ?? ""] ?? "Não foi possível conectar o Google Drive." };
}
