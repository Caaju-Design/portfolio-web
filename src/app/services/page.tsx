import type { Metadata } from "next";

import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { DisciplineCards } from "@/components/sections/DisciplineCards";
import { Comparador } from "@/components/gerativo/Comparador";
import { Section, SectionHeader } from "@/components/ui/Section";
import { disciplines, stages } from "@/content/disciplines";
import { tiers } from "@/content/services";

export const metadata: Metadata = {
  title: "Services",
  description:
    "Strategy, design and evolution. Caáju doesn't build software: we make products simple for the people who use them, and we measure it.",
  alternates: { canonical: "/services" },
};

const faqs = [
  {
    q: "How do you price?",
    a: "Fixed for sprints and projects, monthly for partnerships. We'd rather quote after understanding what you actually need than anchor you to a number that fits someone else's problem. You'll have it in writing within a day of the call.",
  },
  {
    q: "How many clients do you take at once?",
    a: "Few, on purpose. We're selective: we take on work where design is treated as an investment, so every client gets senior attention, not a slot in a queue.",
  },
  {
    q: "What if it isn't working?",
    a: "Partnerships are monthly, with 30 days' notice and a no-penalty exit in the first two weeks. You shouldn't need a lawyer to stop working with us.",
  },
  {
    q: "Do you work with my timezone?",
    a: "We're in Rio de Janeiro, UTC−3. Six hours of real overlap with New York, five with London. Not a handover window — actual shared working hours.",
  },
  {
    q: "Do you build the product?",
    a: "No, and that's on purpose. Engineering stays with your team or with technology partners we connect you with. What we own is simplicity: we design it, document it in Portinari, follow the build and measure it, in usability tests before launch and in real usage after.",
  },
];

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faqs.map((f) => ({
    "@type": "Question",
    name: f.q,
    acceptedAnswer: { "@type": "Answer", text: f.a },
  })),
};

export default function ServicesPage() {
  return (
    <>
      <Section spacing="loose">
        <SectionHeader
          as="h1"
          eyebrow="Services"
          title="We don't build products. We make them simple, and measure it."
          description="Your team or your technology partners write the code. We make sure what they build is simple for the people who use it: we investigate the problem, design the answer, stay through the build and measure the result."
        />
        <DisciplineCards items={disciplines} className="mt-14" />
      </Section>

      <Section spacing="tight" className="border-y border-border bg-surface">
        <SectionHeader
          eyebrow="How we work"
          title="Six steps, from the problem to the next version"
          description="Every engagement follows the same method. Portinari, our own design platform, keeps every decision documented so people and AI agents can build from it, and so the knowledge of your product stays with you for the long run."
        />
        <ol className="mt-12 grid gap-px overflow-hidden rounded-(--radius-card) border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
          {stages.map((s, i) => (
            <li key={s.name} className="bg-surface p-6">
              <p className="font-mono text-xs uppercase tracking-[0.18em] text-primary-text">
                {String(i + 1).padStart(2, "0")}
              </p>
              <p className="mt-3 font-display text-xl font-medium">{s.name}</p>
              <p className="mt-3 text-sm leading-relaxed text-muted text-pretty">{s.text}</p>
            </li>
          ))}
        </ol>
      </Section>

      <Section spacing="tight">
        <SectionHeader
          eyebrow="Engagements"
          title="Ways to work with us"
          description="One way in for each front. Scope and investment are agreed on the call, once we understand what you actually need."
        />
        <div className="mt-12 grid gap-6 lg:grid-cols-3">
          {tiers.map((tier) => (
            <Card
              key={tier.slug}
              className={
                tier.featured ? "surface-glow flex flex-col border-inverted" : "flex flex-col"
              }
            >
              <div className="flex items-start justify-between gap-3">
                <h2 className="text-h3">{tier.name}</h2>
                {tier.featured && <Badge tone="primary">Ongoing</Badge>}
              </div>

              <p className="mt-6 font-display text-xl text-primary-text">{tier.cadence}</p>

              <p className="mt-6 text-sm leading-relaxed text-muted text-pretty">{tier.summary}</p>

              <p className="mt-6 border-l-2 border-inverted pl-4 text-sm text-text">
                {tier.bestFor}
              </p>

              <ul className="mt-8 flex-1 space-y-3">
                {tier.includes.map((line) => (
                  <li key={line} className="flex gap-3 text-sm text-muted">
                    <span aria-hidden className="mt-2 size-1 shrink-0 rounded-full bg-primary" />
                    {line}
                  </li>
                ))}
              </ul>

              <Button
                href="/call"
                variant={tier.featured ? "primary" : "secondary"}
                className="mt-8 w-full"
              >
                Book a call
              </Button>
            </Card>
          ))}
        </div>
      </Section>

      {/* ADR-036: primeiro recurso gerativo. Fica depois dos formatos de contrato, que é
          quando o visitante se pergunta se precisa mesmo de alguém de fora. */}
      <Section spacing="tight" id="compare" className="border-y border-border bg-surface">
        <SectionHeader
          eyebrow="Do you even need us?"
          title="On your own or with Caáju"
          description="Tell us where you are and we'll lay the two paths side by side, honestly. Sometimes the answer is that you don't need us yet."
        />
        <div className="mt-12">
          <Comparador />
        </div>
      </Section>

      <Section spacing="tight">
        <SectionHeader
          eyebrow="What we're not"
          title="Not a screen factory"
          description="Not a software house. Not a slide-deck consultancy. A design company that makes your product simple, and measures it."
        />
      </Section>

      <Section spacing="tight">
        <SectionHeader eyebrow="Questions" title="Before you book" />
        <dl className="mt-12 divide-y divide-border border-y border-border">
          {faqs.map((f) => (
            <div key={f.q} className="grid gap-3 py-7 md:grid-cols-[1fr_2fr] md:gap-10">
              <dt className="text-lead text-text">{f.q}</dt>
              <dd className="leading-relaxed text-muted text-pretty">{f.a}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
    </>
  );
}
