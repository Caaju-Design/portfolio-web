import { LINHAS, MAX_LINHA } from "../linhas-do-hero";
import { ORIGENS, type Origem } from "../origem";
import type { Resposta } from "../catalogo";
import { contextoDaCaaju, REGRAS_GERAIS } from "./contexto";
import type { Recurso } from "./tipos";

/** Ideia 11 — o parágrafo do hero pela origem (ADR-039). Linhas e regras em `linhas-do-hero.ts`. */
export type EntradaDoHero = { origem: Origem };

const COMO_CHEGOU: Readonly<Record<Origem, string>> = {
  direto: "typed the address or came back on their own",
  linkedin: "came from LinkedIn, probably from a post by Caáju's founder",
  busca: "came from a search engine",
  ia: "was sent by an AI assistant",
  campanha: "clicked a campaign link",
  indicacao: "followed a link on another website",
};

export const hero: Recurso<EntradaDoHero> = {
  id: "hero",
  versao: "1",
  tipos: ["texto"],
  maxBlocos: 1,

  ler(bruto) {
    const o = (bruto as Record<string, unknown> | null)?.origem;
    return typeof o === "string" && (ORIGENS as readonly string[]).includes(o) ? { origem: o as Origem } : null;
  },

  prompt(e) {
    return {
      sistema: [
        "You write the supporting paragraph under the headline of Caáju's home page. The headline is fixed: 'We make your product simple. And we measure it.'",
        `Keep the core message: Caáju does not develop software; it is the design partner that makes what the team builds simple to use, and proves it with research and real usage data. Adapt the opening to how the visitor arrived. At most ${MAX_LINHA - 20} characters, two sentences.`,
        REGRAS_GERAIS,
        "Layout: exactly one 'texto' block.",
        `What you know about Caáju:\n${contextoDaCaaju()}`,
      ].join("\n\n"),
      usuario: `The visitor ${COMO_CHEGOU[e.origem]}.`,
    };
  },

  estatico(e): Resposta {
    return { blocos: [{ tipo: "texto", texto: LINHAS[e.origem] }] };
  },
};
