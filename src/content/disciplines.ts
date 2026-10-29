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
      "Clarity before anything gets built. Interviews, audits and opportunity mapping that turn a roadmap of opinions into one grounded in evidence. It's usually where working together starts.",
    lead: "Most expensive product mistakes are decided before a single screen exists. Discovery is where I make sure the thing you're about to fund is the thing your users actually need.",
    includes: [
      "Stakeholder and user interviews",
      "UX audit of the current product",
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
    slug: "product-design",
    name: "Product Design",
    summary:
      "Interfaces for complex, data-heavy and regulated products. Flows, prototypes and testing that hold up at enterprise scale, with a lead who stays embedded as the product grows.",
    lead: "I design products for domains where a wrong click costs money: risk, compliance, retail operations, finance. The work is making the complicated feel obvious without pretending it's simple.",
    includes: [
      "Interaction flows and information architecture",
      "High-fidelity interfaces, ready to build",
      "Prototypes validated with real users",
      "Hand-off that engineers actually use",
      "Design direction for the team doing the work",
    ],
    outcomes: [
      "Fewer support tickets and fewer workarounds",
      "Features that ship once instead of three times",
      "A product that sells itself in the demo",
    ],
    tiers: ["fractional-lead", "design-partner", "advisory"],
  },
  {
    slug: "design-systems",
    name: "Design Systems",
    summary:
      "Tokens, components and governance that survive their creator. Built, rescued or audited so every squad stops rebuilding the same button a slightly different way.",
    lead: "A design system is infrastructure, not a Figma library. I build them to be adopted, measured and governed, so they're still standing two reorganisations from now.",
    includes: [
      "Inventory of components and inconsistencies",
      "Token architecture, from brand to code",
      "Component library in design and in code",
      "Governance model and contribution process",
      "Migration plan, sequenced by effort and impact",
    ],
    outcomes: [
      "One way to build each thing, across every squad",
      "New screens assembled, not redrawn",
      "Rebrands and themes as a config change",
    ],
    tiers: ["design-system-audit", "fractional-lead"],
  },
  {
    slug: "websites",
    name: "Websites",
    summary:
      "Marketing sites and product sites that earn trust in the first scroll. Clear messaging, considered motion and a build that loads fast on the cheapest phone in your audience.",
    lead: "A website is often the first product a client touches. I design and build them with the same care as software: art direction, content structure and engineering in one pair of hands.",
    includes: [
      "Messaging and content structure",
      "Art direction and motion",
      "Design and build in Next.js",
      "Accessibility and performance budgets",
      "A content model your team can edit without me",
    ],
    outcomes: [
      "A site that explains what you do in one scroll",
      "Fast on mid-range phones, not only on the office Mac",
      "Something you're proud to send to a prospect",
    ],
    tiers: ["design-partner"],
  },
  {
    slug: "development",
    name: "Development",
    summary:
      "I build what I design, with Caáju behind me: front-end, back-end, AI integration and cloud. Designers and engineers in one team, built for growth and long-term flexibility, not just launch day.",
    lead: "Design that stops at Figma loses half its value in translation. Through Caáju, the studio behind my work, the same team that designs it also builds it, ships it and keeps it running.",
    includes: [
      "Front-end in React and Next.js",
      "Back-end, APIs and data on Firebase and Google Cloud",
      "AI features and internal tools built on LLMs",
      "CI pipelines, tests and auditable releases",
      "Cost guardrails so the cloud bill never surprises you",
    ],
    outcomes: [
      "No translation loss between design and code",
      "Software you can audit, test and hand over",
      "One accountable team from idea to production",
    ],
    tiers: ["design-partner"],
  },
];

export function getDiscipline(slug: string) {
  return disciplines.find((d) => d.slug === slug);
}
