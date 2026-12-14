// Erro com status HTTP, devolvido pelo roteador como { erro } (sem dependências: testável).
export class ErroHttp extends Error {
  constructor(
    readonly status: number,
    mensagem: string,
  ) {
    super(mensagem);
  }
}
