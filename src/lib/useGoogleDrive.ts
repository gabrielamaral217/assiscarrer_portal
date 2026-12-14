import { useCallback, useState } from "react";
import { carregarGis, jaConectou, lembrarConectado, pedirToken, revogarToken } from "./googleAuth";
import { tokenValido } from "./googleDrive";

export type EstadoDrive = "desconectado" | "precisa_renovar" | "conectado";

const CLIENT_ID = import.meta.env?.VITE_GOOGLE_CLIENT_ID as string | undefined;

/**
 * Conexão da pessoa com o próprio Google Drive. O token fica só neste estado React
 * (memória da aba); `conectar` precisa vir de um clique.
 */
export function useGoogleDrive(dica?: string) {
  const [acesso, setAcesso] = useState<{ token: string; expiraEm: number } | null>(null);
  const [lembrado, setLembrado] = useState(() => typeof window !== "undefined" && jaConectou());
  const [conectando, setConectando] = useState(false);

  const estado: EstadoDrive = tokenValido(acesso) ? "conectado" : lembrado ? "precisa_renovar" : "desconectado";

  const conectar = useCallback(async () => {
    if (!CLIENT_ID) throw new Error("O Google Drive ainda não foi habilitado no portal.");
    setConectando(true);
    try {
      await carregarGis();
      const novo = await pedirToken(CLIENT_ID, { dica });
      setAcesso(novo);
      lembrarConectado(true);
      setLembrado(true);
    } finally {
      setConectando(false);
    }
  }, [dica]);

  const desconectar = useCallback(() => {
    if (acesso) revogarToken(acesso.token);
    setAcesso(null);
    lembrarConectado(false);
    setLembrado(false);
  }, [acesso]);

  /** A API respondeu 401: o token venceu ou foi revogado. */
  const marcarVencido = useCallback(() => setAcesso(null), []);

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
