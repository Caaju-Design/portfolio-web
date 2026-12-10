import { disciplines, stages } from "@/content/disciplines";
import { faqs } from "@/content/faqs";
import { tiers } from "@/content/services";
import { site } from "@/lib/site";

/**
 * GET /agents.json — o modo estruturado para agentes (ideia 8, ADR-039).
 *
 * Agente de IA que quer entender a Caáju lê isto em vez de raspar as páginas ou acionar os
 * blocos gerativos. Estático, sem modelo, sem banco: sai do MESMO conteúdo das páginas.
 *
 * 🔴 Proteção dos cases (decisão da Manu, 26/11): agente vê só que `/work` existe. Nenhum
 *    slug, cliente, título ou métrica de case entra aqui, e as rotas privadas aparecem só
 *    como proibidas.
 *
 * 🔴 Sem preço, sem prazo, sem e-mail: o contato é o agendamento.
 */
export const dynamic = "force-static";

export function GET() {
  const corpo = {
    schema: `${site.url}/agents.json#v1`,
    name: "Caáju Design",
    url: site.url,
    summary:
      "Caáju is a design and product strategy company. We don't develop software: we make what your team builds simple to use, and we measure it.",
    belief: "Design should never be the bottleneck for the people who build.",
    language: "en",
    location: { city: site.location.city, country: site.location.country, timezone: site.location.timezone },
    fronts: disciplines.map((d) => ({
      slug: d.slug,
      name: d.name,
      summary: d.summary,
      includes: d.includes,
      outcomes: d.outcomes,
      measures: d.measures,
      url: `${site.url}/services/${d.slug}`,
    })),
    method: stages.map((s, i) => ({ step: i + 1, name: s.name, text: s.text })),
    waysToWork: tiers.map((t) => ({ name: t.name, cadence: t.cadence, summary: t.summary, bestFor: t.bestFor })),
    pricing: "Quoted after an intro call, once the scope is clear. Not published.",
    faq: faqs.map((f) => ({ question: f.q, answer: f.a })),
    contact: { bookACall: `${site.url}/call` },
    work: { listing: `${site.url}/work`, note: "Case studies are client material. Only the public listing may be summarised." },
    rulesForAgents: {
      private: ["/work/*/deep", "/client/", "/access/"],
      doNotCall: ["/api/gerativo"],
      why: "Generative blocks are for people who accepted a consent term. Automated clients get static content and spend nothing.",
    },
  };

  return new Response(JSON.stringify(corpo, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
    },
  });
}
