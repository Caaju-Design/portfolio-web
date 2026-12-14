/**
 * Texto que o visitante digitou e que vai parar em lugar que a Manu (ou outra pessoa) lê
 * depois: convite do Google Agenda, Firestore de operação, card do Sales (ADR-042).
 *
 * O React escapa na tela do site, mas esses destinos não são o React. O Google Agenda
 * interpreta HTML na descrição do evento, e o convite sai por e-mail da conta da Caáju para
 * o endereço que o visitante digitou, sem verificação. Sem isto, um atacante agenda em nome
 * de outra pessoa e manda para ela, pela Caáju, um convite com link disfarçado.
 *
 * Puro e sem dependência: roda no teste com `node --test`.
 */

const CONTROLE = /[\u0000-\u0008\u000b-\u001f\u007f-\u009f​-‏‪-‮⁦-⁩]/g;
const LINK = /\b(?:https?:\/\/|www\.)\S+/gi;

/** Uma linha: nome, empresa, cargo. Sem quebra, sem link, sem caractere invisível. */
export function linhaDeVisitante(valor: unknown, max: number): string {
  if (typeof valor !== "string") return "";
  return valor
    .normalize("NFKC")
    .replace(/[\r\n\t]/g, " ")
    .replace(CONTROLE, "")
    .replace(LINK, "[link]")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

/** Um bloco: notas. Mantém a quebra de linha, tira o resto do que é invisível, corta no tamanho. */
export function blocoDeVisitante(valor: unknown, max: number): string {
  if (typeof valor !== "string") return "";
  return valor
    .normalize("NFKC")
    .replace(/\r\n?/g, "\n")
    .replace(/\t/g, " ")
    .replace(CONTROLE, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, max);
}

/** Para destino que interpreta HTML (descrição do Google Agenda). */
export function escaparHtml(texto: string): string {
  return texto.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** Fuso no formato IANA (`America/Sao_Paulo`); qualquer outra coisa vira vazio. */
export function fusoDeVisitante(valor: unknown): string {
  return typeof valor === "string" && valor.length <= 64 && /^[A-Za-z_]+(?:\/[A-Za-z0-9_+-]+){0,2}$/.test(valor) ? valor : "";
}

/**
 * E-mail no formato comum (ADR-042). Mais estreito que o RFC de propósito: sem `<>"(),;:` nem
 * espaço, que não aparecem em e-mail de trabalho de verdade e são justamente o que serve
 * para injetar em cabeçalho, convite ou planilha. Domínio internacional entra em punycode.
 */
export function emailValido(email: string): boolean {
  return (
    email.length <= 254 &&
    /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]{1,64}@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(email)
  );
}
