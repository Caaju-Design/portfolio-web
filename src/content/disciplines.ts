/**
 * O que a Caáju faz, em TRÊS FRENTES (plataforma estratégica v1.0, ADR-034): Strategy,
 * Design e Evolution. Fonte dos cards de /services, da home e das páginas /services/[slug].
 *
 * ⚠️ VOZ: "we", a Caáju falando; a Manu aparece como fundador no /about (decisão de
 *    29/11, ADR-034). Frente é O QUE a gente entrega; `tiers` (content/services.ts) é COMO
 *    alguém contrata. Cada frente aponta para o formato de contrato que faz sentido nela.
 *
 * ⚠️ Os cases no Firestore ainda marcam as CINCO disciplinas antigas no campo `disciplines`
 *    (discovery, design-audit, design-systems, product-design, brand). `caseTags` traduz:
 *    um case aparece na frente se marcar qualquer um desses slugs. Não renomeie no banco sem
 *    mexer aqui. As URLs antigas redirecionam em next.config.ts.
 */
export type Discipline = {
  slug: string;
  name: string;
  /** O parágrafo do card na visão geral. */
  summary: string;
  /** A abertura da página da frente. */
  lead: string;
  includes: string[];
  outcomes: string[];
  /** O que a gente mede nesta frente. A Caáju não desenvolve o produto; prova a simplicidade. */
  measures: string[];
  /** Etapas do método (ver `stages`) que esta frente cobre. */
  stages: string[];
  /** Slugs do campo `disciplines` dos cases que provam esta frente. */
  caseTags: string[];
  /** Slugs de `tiers` que são a porta de entrada natural desta frente. */
  tiers: string[];
};

export const disciplines: Discipline[] = [
  {
    slug: "strategy",
    name: "Strategy",
    summary:
      "Clarity before anything gets built. We investigate your business, your users and your market, and turn a roadmap of opinions into decisions grounded in evidence.",
    lead: "Most expensive product mistakes are decided before a single screen exists. Strategy is where we make sure the thing you're about to fund is the thing people actually need.",
    includes: [
      "Discovery and user research",
      "Product and design audit",
      "Opportunity mapping and prioritisation",
      "Product strategy and business model",
      "A roadmap with the reasoning written down",
    ],
    outcomes: [
      "Budget pointed at problems that exist",
      "One shared picture across business, design and engineering",
      "Decisions you can defend",
    ],
    measures: [
      "How many roadmap items rest on evidence, not opinion",
      "Which user problems were validated before the build",
      "Time from question to decision",
    ],
    stages: ["Investigate", "Discover"],
    caseTags: ["strategy", "discovery", "design-audit"],
    tiers: ["strategy-sprint", "evolution-partnership"],
  },
  {
    slug: "design",
    name: "Design",
    summary:
      "Products that are simple to use and ready to grow. Flows, interfaces, design systems and brand, documented so your team and your AI agents can build from them.",
    lead: "Simplicity is earned, not a starting point. We take on the complexity so your users don't have to, and we hand it over as a system, through Portinari, our design platform, not as a pile of screens.",
    includes: [
      "Product design for complex products",
      "Design systems: tokens, components and governance",
      "Brand, visual and verbal identity",
      "Service and process design",
      "Specs and documentation for developers and AI agents",
    ],
    outcomes: [
      "A product that feels like yours, not like every other one",
      "New screens assembled, not redrawn",
      "What ships matches what was approved",
    ],
    measures: [
      "Task success and time on task in usability tests",
      "Errors and dead ends in the key flows",
      "Component reuse in what ships",
    ],
    stages: ["Structure", "Design"],
    caseTags: ["design", "product-design", "design-systems", "brand"],
    tiers: ["design-project", "evolution-partnership"],
  },
  {
    slug: "evolution",
    name: "Evolution",
    summary:
      "A product is never really finished. We stay through the build, measure whether it's really simple to use and keep improving it, as an ongoing partner.",
    lead: "We don't write your code, but we stay through the build. We work alongside your engineers, protect the simplicity of the solution, measure how people actually use it and decide with you what comes next. Everything we learn lives in Portinari, our own design platform, so your product's knowledge stays when people change.",
    includes: [
      "Implementation follow-up and design QA",
      "Connection with technology partners",
      "Success metrics defined up front",
      "Experiments and continuous improvement",
      "Monthly evolution reviews",
    ],
    outcomes: [
      "Quality that survives the build",
      "Decisions based on how the product is actually used",
      "A partner that knows your product, month after month",
    ],
    measures: [
      "Adoption, completion and drop-off in real use",
      "Support tickets caused by usability",
      "How closely what ships matches what was designed",
    ],
    stages: ["Enable", "Evolve"],
    caseTags: ["evolution"],
    tiers: ["evolution-partnership"],
  },
];

/** O método da Caáju, em seis etapas (plataforma estratégica v1.0 §8). */
export const stages = [
  { name: "Investigate", text: "Understand the business, the users, the processes and the market." },
  { name: "Discover", text: "Find the opportunities, question the assumptions, frame hypotheses." },
  { name: "Structure", text: "Define strategy, priorities, journeys and solutions that are viable." },
  { name: "Design", text: "Turn decisions into products, services, experiences and specs." },
  { name: "Enable", text: "Work with the technology partners and protect quality in the build." },
  { name: "Evolve", text: "Measure results, learn from evidence, find the next opportunity." },
];

export function getDiscipline(slug: string) {
  return disciplines.find((d) => d.slug === slug);
}

/** As URLs das cinco disciplinas antigas e a frente que as absorveu (ver next.config.ts). */
export const legacyDisciplineRedirects: Record<string, string> = {
  discovery: "strategy",
  "design-audit": "strategy",
  "design-systems": "design",
  "product-design": "design",
  brand: "design",
};
