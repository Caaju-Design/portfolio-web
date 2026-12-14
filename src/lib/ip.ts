/**
 * O IP de quem fez o pedido (ADR-042, pendência 71). Usado por toda cota e todo rate limit.
 *
 * Ordem de confiança na Vercel (https://vercel.com/docs/headers/request-headers):
 * 1. `x-vercel-forwarded-for` — a Vercel põe, e continua certo mesmo com outro proxy na frente.
 * 2. `x-real-ip` — igual ao de cima, sem a garantia do proxy.
 * 3. `x-forwarded-for`, o primeiro da lista — a Vercel sobrescreve hoje, mas fora dela (ou
 *    atrás de outro proxy) o primeiro valor é o que o CLIENTE escreveu. Fica por último.
 *
 * Puro e sem dependência: roda no teste com `node --test`.
 */
export function ipDoCliente(cabecalhos: Pick<Headers, "get">): string {
  for (const nome of ["x-vercel-forwarded-for", "x-real-ip", "x-forwarded-for"]) {
    const valor = cabecalhos.get(nome)?.split(",")[0]?.trim();
    if (valor) return valor.slice(0, 64);
  }
  return "";
}
