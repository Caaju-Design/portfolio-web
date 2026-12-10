/**
 * De onde o visitante chegou, em poucas caixas (ideia 11, ADR-039). Roda no NAVEGADOR,
 * com o `document.referrer` e o `?utm_source` da própria página.
 *
 * ⚠️ Lista própria, de propósito, em vez de importar `lib/trafego/classificar`: o
 *    `check-adr` barra `trafego/*` nas pastas gerativas (ADR-036), porque ao lado mora quem
 *    grava no banco de operação. Aqui é menos fino e não precisa ser mais.
 *
 * 🔴 Só a CAIXA sai daqui. O endereço de quem indicou nunca vai para o servidor nem para
 *    o modelo, e é a caixa que vira chave de cache: no máximo seis respostas por versão.
 */
export const ORIGENS = ["linkedin", "busca", "ia", "campanha", "indicacao", "direto"] as const;
export type Origem = (typeof ORIGENS)[number];

const BUSCA = /(^|\.)(google\.|bing\.com|duckduckgo\.com|yahoo\.|ecosia\.org|yandex\.|baidu\.com|search\.brave\.com|startpage\.com|qwant\.com)/;
const IA = /(^|\.)(chatgpt\.com|chat\.openai\.com|perplexity\.ai|claude\.ai|gemini\.google\.com|copilot\.microsoft\.com|you\.com|phind\.com)$/;
const LINKEDIN = /(^|\.)(linkedin\.com|lnkd\.in)$/;

export function origemDe(referrer: string, busca: string, hostDoSite: string): Origem {
  const utm = new URLSearchParams(busca).get("utm_source")?.toLowerCase() ?? "";
  if (utm.includes("linkedin")) return "linkedin";
  if (utm) return "campanha";

  let host = "";
  try {
    host = referrer ? new URL(referrer).hostname.toLowerCase() : "";
  } catch {
    return "direto";
  }
  if (!host || host === hostDoSite || host.endsWith(`.${hostDoSite}`)) return "direto";
  if (LINKEDIN.test(host)) return "linkedin";
  if (IA.test(host)) return "ia";
  if (BUSCA.test(host)) return "busca";
  return "indicacao";
}
