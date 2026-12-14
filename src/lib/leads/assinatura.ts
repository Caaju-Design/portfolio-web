import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * A assinatura do contrato com o Sales do OS (ADR-037): HMAC-SHA256 sobre
 * `carimbo + "." + corpo`, em `sha256=<hex>`. Pura, para o teste rodar sem `server-only`.
 */
export function assinar(corpo: string, carimbo: string, segredo: string): string {
  return `sha256=${createHmac("sha256", segredo).update(`${carimbo}.${corpo}`).digest("hex")}`;
}

export const ID_EXTERNO = /^site_[a-f0-9]{24}$/;

/**
 * O selo do lead da aba (ADR-042, pendência 65). O navegador recebe `idExterno.hora.selo`,
 * nunca o `idExterno` puro, e devolve igual na auditoria e no agendamento. O servidor só
 * aceita o que ele mesmo selou, dentro de 48 h: quem descobrir um `idExterno` alheio não
 * consegue anexar auditoria nem contato no card dos outros.
 *
 * `hora` é a hora UNIX em base 36; o selo é HMAC-SHA256 truncado em 128 bits.
 */
const VALIDADE_HORAS = 48;

const seloDe = (id: string, hora: string, chave: string) =>
  createHmac("sha256", chave).update(`lead-da-aba.${id}.${hora}`).digest("hex").slice(0, 32);

export function selarLead(id: string, chave: string, agora = Date.now()): string {
  const hora = Math.floor(agora / 3_600_000).toString(36);
  return `${id}.${hora}.${seloDe(id, hora, chave)}`;
}

export function abrirLead(token: unknown, chave: string, agora = Date.now()): string | null {
  if (typeof token !== "string" || token.length > 80) return null;
  const [id, hora, selo, ...resto] = token.split(".");
  if (resto.length || !id || !hora || !selo || !ID_EXTERNO.test(id) || !/^[0-9a-z]{1,8}$/.test(hora)) return null;
  const idade = Math.floor(agora / 3_600_000) - parseInt(hora, 36);
  if (idade < 0 || idade > VALIDADE_HORAS) return null;
  const esperado = Buffer.from(seloDe(id, hora, chave));
  const recebido = Buffer.from(selo);
  return recebido.length === esperado.length && timingSafeEqual(recebido, esperado) ? id : null;
}
