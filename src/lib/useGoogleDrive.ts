import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import {
  carregarGis,
  jaConectou,
  lembrarConectado,
  lerAcesso,
  limparAcesso,
  ouvirAcesso,
  pedirToken,
  revogarToken,
  salvarAcesso,
} from "./googleAuth";
import { tokenValido } from "./googleDrive";

export type EstadoDrive = "desconectado" | "precisa_renovar" | "conectado";

const CLIENT_ID = import.meta.env?.VITE_GOOGLE_CLIENT_ID as string | undefined;

/**
 * Conexão da pessoa com o próprio Google Drive. O token fica só na memória da aba
 * (`googleAuth.ts`), compartilhado entre as telas e apagado no logout.
 * `conectar` precisa vir de um clique.
 */
export function useGoogleDrive(dica?: string) {
  const acesso = useSyncExternalStore(ouvirAcesso, lerAcesso, () => null);
  const [lembrado, setLembrado] = useState(() => typeof window !== "undefined" && jaConectou());
  const [conectando, setConectando] = useState(false);

  // carrega o script do Google ao abrir a tela, para o popup sair ainda dentro do clique
  useEffect(() => {
    if (CLIENT_ID) carregarGis().catch(() => undefined);
  }, []);

  const estado: EstadoDrive = tokenValido(acesso) ? "conectado" : lembrado ? "precisa_renovar" : "desconectado";

  const conectar = useCallback(async () => {
    if (!CLIENT_ID) throw new Error("O Google Drive ainda não foi habilitado no portal.");
    setConectando(true);
    try {
      await carregarGis();
      salvarAcesso(await pedirToken(CLIENT_ID, { dica }));
      lembrarConectado(true);
      setLembrado(true);
    } finally {
      setConectando(false);
    }
  }, [dica]);

  const desconectar = useCallback(() => {
    if (acesso) revogarToken(acesso.token);
    limparAcesso();
    lembrarConectado(false);
    setLembrado(false);
  }, [acesso]);

  /** A API respondeu 401: o token venceu ou foi revogado. */
  const marcarVencido = useCallback(() => limparAcesso(), []);

  return {
    habilitado: Boolean(CLIENT_ID),
    estado,
    token: estado === "conectado" ? acesso!.token : null,
    conectando,
    conectar,
    desconectar,
    marcarVencido,
  };
}
