/**
 * Classificação de uma página vista (ADR-033 do site · ADR-0087 do OS).
 *
 * TypeScript puro, sem `@/`, sem Firestore e sem Next: é o que o `node --test` roda sem
 * subir o app. Tudo que decide o que vira contador mora aqui; quem grava (`registrar.ts`)
 * só soma o que esta função devolve.
 *
 * ⛔ Nada daqui guarda o valor que veio do navegador. O caminho só vira chave se casar com
 *    uma rota conhecida, o host de quem indicou só vira uma das `Origem`, e o `utm_*` só
 *    diz "veio de campanha". Valor livre do visitante nunca vira chave de mapa: com chave
 *    livre, qualquer um incharia o documento do dia até o limite de 1 MiB do Firestore.
 */

export type Tipo = "humano" | "robo";

export type Origem =
  | "organico"
  | "ia"
  | "social"
  | "campanha"
  | "indicacao"
  | "direto"
  | "interno";

export const ORIGENS: readonly Origem[] = [
  "organico",
  "ia",
  "social",
  "campanha",
  "indicacao",
  "direto",
  "interno",
];

/**
 * Lista própria em vez da dependência `isbot`: o site instala pelo GitHub Packages
 * (caaju-ui) e cada dependência nova é um pacote a mais no caminho do build. A lista
 * cobre os nomes que se declaram robô; o robô que mente no user-agent e roda JS é pego
 * pelo `navigator.webdriver` quando é automação de navegador. O que sobra é piso, e a
 * tela diz isso (P591 do OS).
 */
const ROBO =
  /bot\b|bot\/|crawl|spider|slurp|scrap|headless|lighthouse|pagespeed|preview|facebookexternalhit|embedly|quora link|whatsapp|telegram|python|curl\/|wget|httpclient|okhttp|axios|node-fetch|go-http|java\/|libwww|phantom|puppeteer|playwright|selenium|chrome-lighthouse|gptbot|chatgpt-user|oai-searchbot|claudebot|claude-user|claude-searchbot|anthropic-ai|perplexity|bytespider|amazonbot|applebot|ccbot|meta-externalagent|google-extended|googleother|mediapartners|adsbot|duckassist/i;

export function ehRobo(userAgent: string | null | undefined, webdriver: unknown): boolean {
  if (webdriver === true) return true;
  // Sem user-agent nenhum, navegador de gente não chega: todo navegador manda um.
  if (!userAgent) return true;
  return ROBO.test(userAgent);
}

const BUSCADORES = [
  "google.",
  "bing.com",
  "duckduckgo.com",
  "search.yahoo.",
  "yahoo.com",
  "ecosia.org",
  "yandex.",
  "baidu.com",
  "search.brave.com",
  "startpage.com",
  "qwant.com",
];

const IAS = [
  "chatgpt.com",
  "chat.openai.com",
  "perplexity.ai",
  "claude.ai",
  "gemini.google.com",
  "copilot.microsoft.com",
  "you.com",
  "phind.com",
];

const SOCIAIS = [
  "linkedin.com",
  "lnkd.in",
  "instagram.com",
  "facebook.com",
  "fb.me",
  "l.facebook.com",
  "x.com",
  "twitter.com",
  "t.co",
  "threads.net",
  "youtube.com",
  "youtu.be",
  "whatsapp.com",
  "wa.me",
  "reddit.com",
  "behance.net",
  "dribbble.com",
  "medium.com",
  "bsky.app",
];

/** RFC 1035: nome de host tem no máximo 253 caracteres, só letra, dígito, ponto e hífen. */
const HOST = /^(?=.{1,253}$)[a-z0-9-]+(\.[a-z0-9-]+)*$/;

export function hostValido(valor: unknown): string | null {
  if (typeof valor !== "string") return null;
  const host = valor.trim().toLowerCase().replace(/^www\./, "");
  return HOST.test(host) ? host : null;
}

function casa(host: string, lista: readonly string[]): boolean {
  return lista.some((item) =>
    item.endsWith(".") ? host.startsWith(item) || host.includes(`.${item}`) : host === item || host.endsWith(`.${item}`),
  );
}

/**
 * A ordem importa: IA vem antes de buscador porque `gemini.google.com` também casa com
 * `google.`; campanha vem antes de tudo menos interno, porque link de campanha num post do
 * LinkedIn é campanha, não social.
 */
export function origemDe(entrada: {
  referer: string | null;
  hostDoSite: string;
  temUtm: boolean;
}): Origem {
  const host = entrada.referer;
  const doSite = hostValido(entrada.hostDoSite);
  if (host && doSite && (host === doSite || host.endsWith(`.${doSite}`))) return "interno";
  if (entrada.temUtm) return "campanha";
  if (!host) return "direto";
  if (casa(host, IAS)) return "ia";
  if (casa(host, BUSCADORES)) return "organico";
  if (casa(host, SOCIAIS)) return "social";
  return "indicacao";
}

/**
 * O caminho só vira chave se for rota do site. `fixas` são as rotas sem parâmetro;
 * `cases` e `servicos` são os slugs que existem hoje. Qualquer outro caminho é `outra`.
 *
 * A barra final e a query saem antes de comparar: `/work/` e `/work?x=1` são `/work`.
 */
export function paginaDe(
  caminho: unknown,
  conhecidas: { fixas: ReadonlySet<string>; cases: ReadonlySet<string>; servicos: ReadonlySet<string> },
): string {
  if (typeof caminho !== "string" || !caminho.startsWith("/")) return "outra";
  const limpo = caminho.split(/[?#]/)[0].replace(/\/+$/, "") || "/";
  if (conhecidas.fixas.has(limpo)) return limpo;
  const caso = /^\/work\/([a-z0-9-]+)(\/deep)?$/.exec(limpo);
  if (caso && conhecidas.cases.has(caso[1])) return limpo;
  const servico = /^\/services\/([a-z0-9-]+)$/.exec(limpo);
  if (servico && conhecidas.servicos.has(servico[1])) return limpo;
  return "outra";
}

/** O dia no fuso do site (UTC−3, sem horário de verão desde 2019), como `AAAA-MM-DD`. */
export function diaDe(agora: Date): string {
  const local = new Date(agora.getTime() - 3 * 60 * 60 * 1000);
  return local.toISOString().slice(0, 10);
}
