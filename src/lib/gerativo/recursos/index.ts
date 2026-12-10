import { comparador } from "./comparador";
import { perrengue } from "./perrengue";
import { proposta } from "./proposta";
import type { Recurso } from "./tipos";

/**
 * Os recursos que a rota `/api/gerativo` aceita. Recurso fora desta lista é 404.
 * Fase 1 (ADR-036): comparador. Fase 2 (ADR-037): perrengue e proposta-relâmpago.
 */
export const RECURSOS: Readonly<Record<string, Recurso<never>>> = {
  comparador: comparador as Recurso<never>,
  perrengue: perrengue as Recurso<never>,
  proposta: proposta as Recurso<never>,
};
