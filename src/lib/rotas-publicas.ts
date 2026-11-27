import { disciplines } from "@/content/disciplines";

/**
 * Rotas públicas fixas do site. Uma lista só, lida pelo `sitemap.ts` e pela contagem de
 * tráfego (`lib/trafego`): com duas listas, a rota nova entraria numa e a contagem diria
 * `outra` sem ninguém notar.
 *
 * Apenas rotas públicas. Conteúdo `gated`/`private` nunca entra aqui.
 */
export const rotasPublicas = [
  { path: "", priority: 1.0 },
  { path: "/work", priority: 0.9 },
  { path: "/services", priority: 0.9 },
  ...disciplines.map((d) => ({ path: `/services/${d.slug}`, priority: 0.8 })),
  { path: "/how-we-work", priority: 0.8 },
  { path: "/about", priority: 0.7 },
  { path: "/writing", priority: 0.7 },
  { path: "/lab", priority: 0.7 },
  { path: "/testimonials", priority: 0.6 },
  { path: "/call", priority: 0.8 },
  { path: "/legal/privacy", priority: 0.3 },
] as const;
