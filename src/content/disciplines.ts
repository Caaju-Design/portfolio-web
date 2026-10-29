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
    slug: "research",
    name: "Research",
    summary:
      "Evidence before anything gets built. Interviews, usability tests and audits that turn a roadmap of opinions into one grounded in what users actually do. It's usually where working together starts.",
    lead: "Most expensive product mistakes are decided before a single screen exists. Research is where I make sure the thing you're about to fund is the thing your users actually need.",
    includes: [
      "Stakeholder and user interviews",
      "Usability testing of the current product",
      "UX audit and heuristic review",
      "Opportunity mapping and prioritisation",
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
    slug: "design-system-audit",
    name: "Design System Audit",
    summary:
      "A diagnosis of what your system actually is. Every component, token and inconsistency on the table, with a migration plan sequenced by effort and impact.",
    lead: "Most teams have a design system on paper and five slightly different buttons in production. The audit measures the gap and gives you a plan to close it, in two weeks.",
    includes: [
      "Inventory of components across design and code",
      "Map of inconsistencies and duplicated work",
      "Token architecture review",
      "Adoption and governance assessment",
      "Migration plan, sequenced by effort and impact",
    ],
    outcomes: [
      "An honest picture of what you have",
      "A prioritised plan your engineers agree with",
      "The business case for investing in the system",
    ],
    tiers: ["design-system-audit"],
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
    slug: "prototyping",
    name: "Prototyping",
    summary:
      "Ideas you can click before they cost a sprint. Interactive prototypes, from quick flows to coded high-fidelity, validated with real users before engineering commits.",
    lead: "A prototype is the cheapest place to be wrong. I build them at the fidelity the question needs, from a clickable flow to a coded prototype on real data, and put them in front of users.",
    includes: [
      "Interaction flows and information architecture",
      "Clickable prototypes in Figma",
      "Coded prototypes when motion or data matter",
      "Usability sessions on the prototype",
      "A recommendation on what to build, change or drop",
    ],
    outcomes: [
      "Features that ship once instead of three times",
      "Stakeholders aligned on something they can touch",
      "Risk found in a week, not after launch",
    ],
    tiers: ["fractional-lead", "design-partner"],
  },
  {
    slug: "handoffs",
    name: "Handoffs",
    summary:
      "Design that arrives in engineering ready to build. Specs, states, tokens and edge cases documented, so nothing gets lost between the file and production.",
    lead: "Half the value of a design is lost in translation to code. I hand off work the way engineers want to receive it, and I stay around until it ships looking like it was designed.",
    includes: [
      "Specs for every state, breakpoint and edge case",
      "Components and tokens mapped to the codebase",
      "Annotated flows and acceptance criteria",
      "Design QA on the build before release",
      "Walkthroughs with the engineering team",
    ],
    outcomes: [
      "Fewer back-and-forth questions during the sprint",
      "What ships matches what was approved",
      "Engineers who trust the design files",
    ],
    tiers: ["design-partner", "advisory"],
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
