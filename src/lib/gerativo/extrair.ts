import { limparTexto } from "./higiene.ts";

/**
 * Do HTML da página auditada, só o que a auditoria precisa, como TEXTO (ADR-040). O HTML
 * nunca vai para o modelo nem para o navegador: vai este resumo, limpo pela `limparTexto`.
 *
 * Regex de propósito (sem dependência de parser): é leitura aproximada para dar contexto ao
 * modelo, não renderização. Erra para menos, nunca executa nada.
 */
export type Leitura = {
  titulo: string;
  descricao: string;
  idioma: string;
  temViewport: boolean;
  cabecalhos: string[];
  chamadas: string[];
  imagens: number;
  imagensSemAlt: number;
  links: number;
  formularios: number;
};

const semTags = (s: string) =>
  s.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"');

const atributo = (tag: string, nome: string) =>
  tag.match(new RegExp(`\\b${nome}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, "i"))?.slice(1).find((x) => x !== undefined) ?? "";

export function extrair(html: string): Leitura {
  const limpo = html.replace(/<(script|style|noscript|svg|template)\b[\s\S]*?<\/\1>/gi, " ");
  const metas = limpo.match(/<meta\b[^>]*>/gi) ?? [];
  const meta = (nome: string) => {
    const tag = metas.find((m) => new RegExp(`\\b(?:name|property)\\s*=\\s*["']${nome}["']`, "i").test(m));
    return tag ? atributo(tag, "content") : "";
  };
  const imgs = limpo.match(/<img\b[^>]*>/gi) ?? [];
  const textos = (re: RegExp, max: number, tam: number) =>
    [...limpo.matchAll(re)].map((m) => limparTexto(semTags(m[2] ?? m[1] ?? ""), tam)).filter(Boolean).slice(0, max);

  return {
    titulo: limparTexto(semTags(limpo.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? ""), 120),
    descricao: limparTexto(meta("description") || meta("og:description"), 240),
    idioma: limparTexto(atributo(limpo.match(/<html\b[^>]*>/i)?.[0] ?? "", "lang"), 12),
    temViewport: Boolean(meta("viewport")),
    cabecalhos: textos(/<h([1-3])\b[^>]*>([\s\S]*?)<\/h\1>/gi, 12, 100),
    chamadas: textos(/<(button)\b[^>]*>([\s\S]*?)<\/button>/gi, 8, 40),
    imagens: imgs.length,
    imagensSemAlt: imgs.filter((t) => !/\balt\s*=/i.test(t)).length,
    links: (limpo.match(/<a\b[^>]*href/gi) ?? []).length,
    formularios: (limpo.match(/<form\b/gi) ?? []).length,
  };
}

export function leituraEmTexto(l: Leitura): string {
  return [
    `Title: ${l.titulo || "(missing)"}`,
    `Meta description: ${l.descricao || "(missing)"}`,
    `Language attribute: ${l.idioma || "(missing)"}`,
    `Mobile viewport meta: ${l.temViewport ? "yes" : "no"}`,
    `Headings (h1-h3, in order): ${l.cabecalhos.join(" | ") || "(none)"}`,
    `Button labels: ${l.chamadas.join(" | ") || "(none)"}`,
    `Images: ${l.imagens}, without alt: ${l.imagensSemAlt}`,
    `Links: ${l.links}. Forms: ${l.formularios}.`,
  ].join("\n");
}
