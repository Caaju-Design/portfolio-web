import { comparador } from "./comparador";
import { faq } from "./faq";
import { persona } from "./persona";
import { roadmap } from "./roadmap";
import { simulador } from "./simulador";
import { perrengue } from "./perrengue";
import { proposta } from "./proposta";
import type { Recurso } from "./tipos";

/**
 * Os recursos que a rota `/api/gerativo` aceita. Recurso fora desta lista é 404.
 * Fase 1 (ADR-036): comparador. Fase 2 (ADR-037): perrengue e proposta-relâmpago.
 * Fase 3 (ADR-038): persona, FAQ, roadmap e simulador de DS.
 */
export const RECURSOS: Readonly<Record<string, Recurso<never>>> = {
  comparador: comparador as Recurso<never>,
  perrengue: perrengue as Recurso<never>,
  proposta: proposta as Recurso<never>,
  persona: persona as Recurso<never>,
  faq: faq as Recurso<never>,
  roadmap: roadmap as Recurso<never>,
  simulador: simulador as Recurso<never>,
};
