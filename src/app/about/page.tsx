import type { Metadata } from "next";

import { GoldenCircle } from "@/components/gerativo/GoldenCircle";
import { FinalCta } from "@/components/sections/FinalCta";
import { Button } from "@/components/ui/Button";
import { Section, SectionHeader } from "@/components/ui/Section";
import { clients } from "@/content/clients";
import { testimonials } from "@/content/testimonials";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "About",
  description:
    "Emanuel Ágape — nine years in product design, from Angra dos Reis to enterprise retail and B2B SaaS. Product leadership, design systems and AI-assisted workflows.",
  alternates: { canonical: "/about" },
};

/** Princípios de produto. Vieram do bloco "Filosofia" do briefing original. */
const principles = [
  {
    title: "Data before opinion",
    body: "The loudest voice in the room isn't a research method. If we can't point at evidence, we're guessing — and guessing is expensive at engineering rates.",
  },
  {
    title: "Systems before screens",
    body: "A beautiful screen solves one problem once. A system solves it every time, including after I'm gone. That's the difference between a project and an asset.",
  },
  {
    title: "AI as an amplifier, not a gimmick",
    body: "I use AI to move faster through discovery, documentation and prototyping. Not to put a chat box on a product that didn't need one.",
  },
  {
    title: "Scale from the first flow",
    body: "Most rework comes from decisions made when nobody was thinking about the tenth use case. Cheap to consider early, brutal to retrofit.",
  },
  {
    title: "Product is business, not interface",
    body: "If a design decision can't be connected to something the business cares about, it's decoration. Decoration is fine — just not at this price.",
  },
];

const timeline = [
  {
    period: "Origin",
    title: "Angra dos Reis",
    body: "I didn't start in a design studio in São Paulo. I started far from the centre of things, which turned out to be useful practice for working remotely with teams on another continent.",
  },
  {
    period: "Foundations",
    title: "Marketing, then data",
    body: "I came to product through marketing and then through data science — which is why I tend to ask what a change will move before asking what it should look like.",
  },
  {
    period: "Craft",
    title: "UX and product",
    body: "Years of hands-on work across fintech, e-commerce, healthcare, legal tech and retail. Enough different domains to know that the pattern is never quite the same twice.",
  },
  {
    period: "Scale",
    title: "Enterprise and B2B SaaS",
    body: "Product design for Carrefour Brasil, EHS and risk management platforms, corporate SaaS and enterprise design systems. Complex domains, real constraints, actual users.",
  },
  {
    period: "Now",
    title: "Leadership",
    body: "Leading design functions rather than just producing design. Two designers who reported to me have said so publicly, which matters more than me saying it.",
  },
];

/**
 * "Journey and impact", no molde do About da afternow.co.
 * 🔴 Só número que o próprio site prova: os anos estão no título desta página, as
 *    recomendações e os clientes são contados das listas que alimentam /testimonials e o
 *    rodapé, e as indústrias são as da linha do tempo acima. Número sem fonte não entra.
 */
const impact = [
  { value: "9", label: "Years in product design" },
  { value: String(testimonials.length), label: "Recommendations from people I've worked with" },
  { value: String(clients.length), label: "Enterprise companies I've designed for" },
  { value: "5", label: "Industries: fintech, e-commerce, healthcare, legal tech and retail" },
];

/** Eu na frente, a Caáju atrás: a voz do site (decisão da Manu, 29/10). */
const studio = [
  {
    title: "Me",
    body: "I'm the person in your meetings. I lead the research, make the design calls, set the bar for the team and answer for the result. No account manager between us.",
  },
  {
    title: "Caáju",
    body: "The studio behind my work. When the job needs more hands — brand, engineering, a design system built in code — Caáju builds it with me, under my direction, as one team.",
  },
];

const education = [
  ["MBA", "Data Science & Artificial Intelligence"],
  ["Undergraduate", "Data Science — FIAP"],
  ["Undergraduate", "Marketing"],
  ["Language", "English immersion — South Africa"],
];

export default function AboutPage() {
  return (
    <>
      <Section spacing="loose">
        <SectionHeader
        as="h1"
          eyebrow="About"
          title="Nine years turning complex problems into products people actually use"
          description="I'm Emanuel Ágape. I lead design for teams building things that are genuinely difficult — regulated domains, enterprise scale, systems that have to survive their creator."
        />
        <div className="mt-10 flex flex-wrap gap-4">
          <Button href="/call">Book a call</Button>
          <Button href="/testimonials" variant="secondary">
            Read the references
          </Button>
        </div>
      </Section>

      <Section spacing="tight" className="bg-inverted text-on-inverted">
        <h2 className="font-mono text-xs uppercase tracking-[0.18em] text-on-inverted-muted">
          My journey and impact
        </h2>
        <dl className="mt-10 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
          {impact.map((item) => (
            <div key={item.label}>
              <dt className="sr-only">{item.label}</dt>
              <dd>
                <span className="block font-display text-6xl font-semibold leading-none tracking-tight md:text-7xl">
                  {item.value}
                </span>
                <span className="mt-4 flex gap-3 text-sm text-on-inverted-muted text-pretty">
                  <span aria-hidden className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary" />
                  {item.label}
                </span>
              </dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section spacing="tight" className="border-b border-border bg-surface">
        <ol className="space-y-12">
          {timeline.map((item) => (
            <li key={item.period} className="grid gap-4 md:grid-cols-[10rem_1fr] md:gap-12">
              <p className="font-mono text-xs uppercase tracking-[0.18em] text-primary-text">
                {item.period}
              </p>
              <div className="max-w-2xl">
                <h2 className="text-h3">{item.title}</h2>
                <p className="mt-3 leading-relaxed text-muted text-pretty">{item.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </Section>

      <Section>
        <SectionHeader
          eyebrow="Clients"
          title="Companies I've designed for, big and complex"
          description="Retail at national scale, banking, payments and risk platforms. The kind of product where a design decision has to survive legal, engineering and a few million users."
        />
        <ul className="mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {clients.map((c) => (
            <li
              key={c}
              className="flex min-h-36 items-end rounded-(--radius-card) bg-inverted p-6 font-display text-2xl font-medium text-on-inverted"
            >
              {c}
            </li>
          ))}
        </ul>
        <Button href="/testimonials" variant="secondary" className="mt-8">
          Read what they said
        </Button>
      </Section>

      <Section spacing="tight">
        <SectionHeader
          eyebrow="Who you work with"
          title="One lead, and a studio behind me"
          description="Most companies juggle a strategist, an agency and a freelancer, and the pieces never quite fit. With me it's one point of accountability from the first interview to the build."
        />
        <div className="mt-12 grid gap-6 md:grid-cols-2">
          {studio.map((item) => (
            <div key={item.title} className="rounded-(--radius-card) bg-surface p-8 shadow-(--sombra-cartao)">
              <h3 className="text-h3">{item.title}</h3>
              <p className="mt-3 leading-relaxed text-muted text-pretty">{item.body}</p>
            </div>
          ))}
        </div>
      </Section>

      {/* ADR-039 (ideia 6): o Golden Circle da ideia do visitante. Ele traz o porquê, a
          Caáju desenha o como, o time dele constrói o quê. */}
      <Section spacing="tight" id="your-why">
        <SectionHeader
          eyebrow="Start with why"
          title="You bring the why. We design the how. Your team builds it."
          description="Tell us your idea in a sentence and see where each of us comes in."
        />
        <div className="mt-12">
          <GoldenCircle />
        </div>
      </Section>

      <Section>
        <SectionHeader
          eyebrow="How I think about product"
          title="Five principles I actually apply"
          description="Not a manifesto. These are the arguments I end up making in real meetings."
        />
        <div className="mt-12 grid gap-px overflow-hidden rounded-(--radius-card) border border-border bg-border md:grid-cols-2">
          {principles.map((p) => (
            <div key={p.title} className="bg-surface p-8">
              <h3 className="text-h3">{p.title}</h3>
              <p className="mt-3 text-sm leading-relaxed text-muted text-pretty">{p.body}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section spacing="tight">
        <div className="grid gap-12 md:grid-cols-2">
          <div>
            <h2 className="font-mono text-xs uppercase tracking-[0.18em] text-primary-text">
              Education
            </h2>
            <dl className="mt-6 divide-y divide-border border-y border-border">
              {education.map(([label, value]) => (
                <div key={value} className="grid grid-cols-[7rem_1fr] gap-4 py-4">
                  <dt className="text-xs text-subtle">{label}</dt>
                  <dd className="text-sm">{value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div>
            <h2 className="font-mono text-xs uppercase tracking-[0.18em] text-primary-text">
              Where I work from
            </h2>
            <p className="mt-6 leading-relaxed text-muted text-pretty">
              {site.location.city}, {site.location.country} — {site.location.timezone}.
              That means {site.overlap}. Not a handover window at the edge of the day:
              actual shared working hours, when decisions get made.
            </p>
            <p className="mt-4 leading-relaxed text-muted text-pretty">
              I work remotely with teams across the US and Europe, and invoice in USD
              through {site.legalEntity}.
            </p>
            <Button href="/how-we-work" variant="secondary" className="mt-8">
              How engagements work
            </Button>
          </div>
        </div>
      </Section>

      <FinalCta />
    </>
  );
}
