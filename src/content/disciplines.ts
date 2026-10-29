/**
 * O que eu faço, por disciplina. Fonte dos cinco cards de /services e das páginas
 * /services/[slug]. Referência de estrutura: os serviços da afternow.co.
 *
 * ⚠️ VOZ: primeira pessoa, "I", com a Caáju como o estúdio que executa (decisão da Manu,
 *    29/10). Disciplina é O QUE eu entrego; `tiers` (content/services.ts) é COMO alguém me
 *    contrata. Uma página de disciplina aponta para os tiers que fazem sentido nela.
 *
 * ⚠️ Os cases que provam cada disciplina saem do campo `disciplines` do case no Firestore,
 *    pelo `slug` daqui. Trocar um slug quebra o elo em silêncio: mude nos dois lugares.
 */
export type Discipline = {
  slug: string;
  name: string;
  /** O parágrafo do card na visão geral. */
  summary: string;
  /** A abertura da página da disciplina. */
  lead: string;
  includes: string[];
  outcomes: string[];
  /** Slugs de `tiers` que são a porta de entrada natural desta disciplina. */
  tiers: string[];
};

export const disciplines: Discipline[] = [
  {
    slug: "discovery",
    name: "Discovery & Strategy",
    summary:
      "Clarity before anything gets built. Research, interviews and opportunity mapping that turn a roadmap of opinions into one grounded in evidence. It's usually where working together starts.",
    lead: "Most expensive product mistakes are decided before a single screen exists. Discovery is where I make sure the thing you're about to fund is the thing your users actually need.",
    includes: [
      "Stakeholder and user interviews",
      "Usability research on the current product",
      "Opportunity mapping and prioritisation",
      "A roadmap with the reasoning written down",
      "Findings presented to your leadership",
    ],
    outcomes: [
      "Engineering budget pointed at problems that exist",
      "A shared picture of the user across product, design and engineering",
      "Decisions you can defend in the next board meeting",
    ],
    tiers: ["discovery-sprint", "fractional-lead"],
  },
  {
    slug: "design-audit",
    name: "Design Audit",
    summary:
      "A diagnosis of where your product and your design system really stand. Every flow, component and inconsistency on the table, with a plan sequenced by effort and impact.",
    lead: "Most products carry years of small decisions nobody revisited, and a design system that exists on paper next to five slightly different buttons in production. The audit measures the gap and gives you a plan to close it.",
    includes: [
      "UX audit and heuristic review of key flows",
      "Inventory of components across design and code",
      "Token architecture and adoption review",
      "Map of inconsistencies and duplicated work",
      "Plan sequenced by effort and impact",
    ],
    outcomes: [
      "An honest picture of what you have",
      "A prioritised plan your engineers agree with",
      "The business case for fixing it",
    ],
    tiers: ["design-system-audit", "discovery-sprint"],
  },
  {
    slug: "design-systems",
    name: "Design Systems",
    summary:
      "Tokens, components and governance that survive their creator. Built or rescued so every squad stops rebuilding the same button a slightly different way.",
    lead: "A design system is infrastructure, not a Figma library. I build them to be adopted, measured and governed, so they're still standing two reorganisations from now.",
    includes: [
      "Token architecture, from brand to code",
      "Component library in design and in code",
      "Documentation people actually read",
      "Governance model and contribution process",
      "Adoption support across squads",
    ],
    outcomes: [
      "One way to build each thing, across every squad",
      "New screens assembled, not redrawn",
      "Rebrands and themes as a config change",
    ],
    tiers: ["fractional-lead", "design-partner"],
  },
  {
    slug: "product-design",
    name: "Product Design",
    summary:
      "Interfaces for complex, data-heavy and regulated products. Flows, prototypes validated with users and handoffs engineers can build from, with a lead who stays embedded as the product grows.",
    lead: "I design products for domains where a wrong click costs money: risk, compliance, retail operations, finance. The work is making the complicated feel obvious, proving it in a prototype, and handing it off so it ships the way it was designed.",
    includes: [
      "Interaction flows and information architecture",
      "Prototypes, from clickable flows to coded high-fidelity",
      "Usability testing before engineering commits",
      "Handoff with specs for every state and edge case",
      "Design QA on the build before release",
    ],
    outcomes: [
      "Features that ship once instead of three times",
      "What ships matches what was approved",
      "A product that sells itself in the demo",
    ],
    tiers: ["fractional-lead", "design-partner", "advisory"],
  },
  {
    slug: "brand",
    name: "Brand",
    summary:
      "Visual and verbal identity that holds up across product, web and pitch. Built alongside the product, so one system works everywhere it matters.",
    lead: "For companies that have outgrown their brand, identity is built alongside the product, not handed over as a PDF. Through Caáju, the studio behind my work, the brand ships as tokens and components from day one.",
    includes: [
      "Brand strategy and positioning",
      "Logo, typography and colour",
      "Art direction and visual language",
      "Guidelines and brand assets",
      "Brand tokens wired into the design system",
    ],
    outcomes: [
      "A brand that looks the same in the deck and in the product",
      "Assets your team can use without me",
      "Something you're proud to send to a prospect",
    ],
    tiers: ["design-partner"],
  },
];

export function getDiscipline(slug: string) {
  return disciplines.find((d) => d.slug === slug);
}
