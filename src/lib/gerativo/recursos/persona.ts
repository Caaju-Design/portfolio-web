import { getDiscipline } from "@/content/disciplines";

import type { Resposta } from "../catalogo";
import { FRENTES } from "./comparador";
import { contextoDaCaaju, curto, REGRAS_GERAIS } from "./contexto";
import type { Recurso } from "./tipos";

/**
 * Ideia 2 — a página da frente lida por quem está chegando (ADR-038). Só escolhas
 * fechadas: 3 frentes × 4 perfis = 12 combinações, todas em cache depois da primeira visita.
 */

export const PERSONAS = ["developer", "founder", "marketing", "product"] as const;

const QUEM: Record<(typeof PERSONAS)[number], string> = {
  developer: "a software developer or tech lead who usually ends up deciding the UI because design isn't there",
  founder: "a founder or CEO who has the vision and needs it made tangible and different, not generic",
  marketing: "a marketing or brand lead who cares about consistency, perception and conversion",
  product: "a product manager who needs evidence to prioritise and a team that stops redoing work",
};

const PITCH: Record<(typeof PERSONAS)[number], string> = {
  developer: "You stop guessing the UI. Every state and edge case is designed and documented, so you build instead of deciding.",
  founder: "The idea leaves your head and gets in front of everyone fast, before the first dollar of development, and it looks like yours.",
  marketing: "One visual language your team and your AI tools can follow, so every page looks like the same company.",
  product: "Decisions with evidence behind them and the reasoning written down, so the roadmap stops being a debate.",
};

export type EntradaDaPersona = { frente: (typeof FRENTES)[number]; persona: (typeof PERSONAS)[number] };

const umDe = <T extends readonly string[]>(lista: T, valor: unknown): T[number] | null =>
  typeof valor === "string" && (lista as readonly string[]).includes(valor) ? (valor as T[number]) : null;

export const persona: Recurso<EntradaDaPersona> = {
  id: "persona",
  versao: "1",
  tipos: ["titulo", "texto", "cartao", "acao"],
  maxBlocos: 6,

  ler(bruto) {
    const b = (bruto ?? {}) as Record<string, unknown>;
    const frente = umDe(FRENTES, b.frente);
    const p = umDe(PERSONAS, b.persona);
    return frente && p ? { frente, persona: p } : null;
  },

  prompt(e) {
    return {
      sistema: [
        "You rewrite one of Caáju's service fronts from the point of view of a specific reader, so they recognise their own day in it.",
        REGRAS_GERAIS,
        "Layout, in this order: one 'titulo' speaking to that reader; one 'texto' of two sentences on the pain they live with; two or three 'cartao' blocks (tom 'secundario') each turning one of the front's deliverables into what changes for that reader, with 1 or 2 etiquetas; one 'acao' with destino 'agendar'.",
        `What you know about Caáju:\n${contextoDaCaaju()}`,
      ].join("\n\n"),
      usuario: `Front: ${e.frente}. Reader: ${QUEM[e.persona]}.`,
    };
  },

  estatico(e): Resposta {
    const frente = getDiscipline(e.frente);
    return {
      blocos: [
        { tipo: "titulo", texto: `${frente?.name ?? "Design"}, from where you sit` },
        { tipo: "texto", texto: PITCH[e.persona] },
        ...(frente?.outcomes ?? []).slice(0, 3).map((o) => ({
          tipo: "cartao" as const,
          titulo: curto(o, 70),
          texto: frente?.lead.slice(0, 420) ?? "",
          tom: "secundario" as const,
          etiquetas: [],
        })).slice(0, 1),
        { tipo: "acao", destino: "agendar", rotulo: "Talk to us about it" },
      ],
    };
  },
};
