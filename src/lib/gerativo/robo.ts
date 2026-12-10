/**
 * Robô e agente não gastam modelo (ideia 8, ADR-039). Quem se declara robô no user-agent
 * recebe a resposta escrita à mão, sem pedido contado, sem cache lido e sem chamada. Para
 * agente existe `/agents.json`, estruturado e de graça.
 *
 * ⚠️ Lista curta e própria (o `check-adr` barra `lib/trafego/*` aqui). Robô que mente no
 *    user-agent cai nas mesmas cotas de gente: é piso, não muro.
 */
const ROBO =
  /bot\b|bot\/|crawl|spider|slurp|scrap|headless|lighthouse|python|curl\/|wget|httpclient|okhttp|axios|node-fetch|go-http|java\/|libwww|puppeteer|playwright|selenium|gptbot|chatgpt-user|oai-searchbot|claude|anthropic-ai|perplexity|bytespider|amazonbot|applebot|ccbot|meta-externalagent|google-extended|googleother/i;

export function pareceRobo(userAgent: string | null | undefined): boolean {
  return !userAgent || ROBO.test(userAgent);
}
