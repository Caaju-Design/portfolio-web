import { comparador } from "./comparador";
import type { Recurso } from "./tipos";

/**
 * Os recursos que a rota `/api/gerativo` aceita. Recurso fora desta lista é 404.
 * Fase 1 (ADR-036): só o comparador. Os próximos entram aqui, um PR por fase.
 */
export const RECURSOS: Readonly<Record<string, Recurso<never>>> = {
  comparador: comparador as Recurso<never>,
};
