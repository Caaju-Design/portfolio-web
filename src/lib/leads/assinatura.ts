import { createHmac } from "node:crypto";

/**
 * A assinatura do contrato com o Sales do OS (ADR-037): HMAC-SHA256 sobre
 * `carimbo + "." + corpo`, em `sha256=<hex>`. Pura, para o teste rodar sem `server-only`.
 */
export function assinar(corpo: string, carimbo: string, segredo: string): string {
  return `sha256=${createHmac("sha256", segredo).update(`${carimbo}.${corpo}`).digest("hex")}`;
}

export const ID_EXTERNO = /^site_[a-f0-9]{24}$/;
