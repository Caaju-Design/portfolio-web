import { auditoria } from "./auditoria";
import { circulo } from "./circulo";
import { comparador } from "./comparador";
import { hero } from "./hero";
import { setor } from "./setor";
import { faq } from "./faq";
import { persona } from "./persona";
import { roadmap } from "./roadmap";
import { simulador } from "./simulador";
import { wireframe } from "./wireframe";
import { perrengue } from "./perrengue";
import { proposta } from "./proposta";
import type { Recurso } from "./tipos";

/**
 * Os recursos que a rota `/api/gerativo` aceita. Recurso fora desta lista é 404.
 * Fase 1 (ADR-036): comparador. Fase 2 (ADR-037): perrengue e proposta-relâmpago.
 * Fase 3 (ADR-038): persona, FAQ, roadmap e simulador de DS.
 * Fase 4 (ADR-039): Golden Circle, hero por origem e case por setor.
 * Fase 5 (ADR-040): auditoria por URL e wireframe de site.
 */
export const RECURSOS: Readonly<Record<string, Recurso<never>>> = {
  comparador: comparador as Recurso<never>,
  perrengue: perrengue as Recurso<never>,
  proposta: proposta as Recurso<never>,
  persona: persona as Recurso<never>,
  faq: faq as Recurso<never>,
  roadmap: roadmap as Recurso<never>,
  simulador: simulador as Recurso<never>,
  circulo: circulo as Recurso<never>,
  hero: hero as Recurso<never>,
  setor: setor as Recurso<never>,
  auditoria: auditoria as Recurso<never>,
  wireframe: wireframe as Recurso<never>,
};
