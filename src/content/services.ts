/**
 * Formas de contratar os serviços da Caáju, uma por frente (ADR-033). Antes eram planos
 * para "me contratar" (Advisory, Fractional Lead, Design Partner); a Manu tirou a pessoa da
 * frente em 29/11: quem contrata, contrata a Caáju.
 */
export type Tier = {
  slug: string;
  name: string;
  /** Preço fora do site por ora — ver ADR-022. Mantido no tipo para retorno fácil. */
  price?: string;
  cadence: string;
  summary: string;
  bestFor: string;
  includes: string[];
  featured?: boolean;
  kind: "retainer" | "project";
};

export const tiers: Tier[] = [
  {
    slug: "strategy-sprint",
    name: "Strategy Sprint",
    cadence: "Fixed scope · three to four weeks",
    kind: "project",
    summary:
      "Structured discovery before you commit budget to the wrong thing. It's usually where working together starts.",
    bestFor: "The roadmap runs on opinion and nobody has talked to users.",
    includes: [
      "Stakeholder and user interviews",
      "Audit of the current product",
      "Opportunity mapping",
      "Prioritised roadmap with rationale",
      "Findings presented to your leadership",
    ],
  },
  {
    slug: "design-project",
    name: "Design Project",
    cadence: "Scoped to the outcome",
    kind: "project",
    summary:
      "A product, a design system or a brand, designed and documented so your team and your AI agents can build from it.",
    bestFor: "You know what needs to exist and need it designed right.",
    includes: [
      "Flows, interfaces and prototypes",
      "Design system on Portinari, our design platform",
      "Brand and visual language",
      "Specs for every state and edge case",
      "Design QA before release",
    ],
  },
  {
    slug: "evolution-partnership",
    name: "Evolution Partnership",
    cadence: "Ongoing · monthly",
    kind: "retainer",
    featured: true,
    summary:
      "We stay with your product: following the build, measuring results and deciding together what to improve next.",
    bestFor: "Your product is live and design has to keep up with it.",
    includes: [
      "Implementation follow-up and design QA",
      "Success metrics defined up front",
      "Monthly evolution review",
      "Experiments and continuous improvement",
      "Specialists from our partner network when needed",
    ],
  },
];
