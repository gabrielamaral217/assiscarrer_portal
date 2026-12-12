import type { ListarArquivosEntrada, ListarArquivosSaida } from "@contratos/drive";
import { dominio } from "./rpc";

const api = dominio("drive");

export const listarArquivos = (dados: ListarArquivosEntrada = {}) =>
  api<ListarArquivosSaida, ListarArquivosEntrada>("listarArquivos", dados);
