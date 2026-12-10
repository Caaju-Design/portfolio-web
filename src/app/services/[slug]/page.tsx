import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CaseCard } from "@/components/case/CaseCard";
import { DisciplineCards } from "@/components/sections/DisciplineCards";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Section, SectionHeader } from "@/components/ui/Section";
import { PersonaNaFrente } from "@/components/gerativo/PersonaNaFrente";
import { Simulador } from "@/components/gerativo/Simulador";
import { WireframeDeSite } from "@/components/gerativo/WireframeDeSite";
import { disciplines, getDiscipline } from "@/content/disciplines";
import { tiers } from "@/content/services";
import { type CaseSummary, listCases } from "@/lib/cases";

/**
 * Uma página por frente (Strategy, Design, Evolution — ADR-034): o que entra, o que fica de resultado, como contratar, os
 * cases que provam e, no fim, as outras disciplinas. Referência: as páginas de serviço da
 * afternow.co, cada uma com detalhes próprios e links para as demais.
 *
 * Mesma ISR do /work (ver o comentário lá): os cases ligados vêm do Firestore.
 */
export const revalidate = 3600;

export function generateStaticParams() {
  return disciplines.map((d) => ({ slug: d.slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const d = getDiscipline(slug);
  if (!d) return {};
  return {
    title: d.name,
    description: d.summary,
    alternates: { canonical: `/services/${d.slug}` },
  };
}

/**
 * ⚠️ Diferente do /work, banco fora do ar NÃO derruba esta página: os cases aqui são
 *    prova complementar, não o conteúdo. Sem eles a seção some e o resto fica de pé.
 */
async function casesDaFrente(tags: readonly string[]): Promise<CaseSummary[]> {
  try {
    return (await listCases()).filter((c) => c.disciplines?.some((t) => tags.includes(t)));
  } catch {
    return [];
  }
}

export default async function DisciplinePage({ params }: Props) {
  const { slug } = await params;
  const d = getDiscipline(slug);
  if (!d) notFound();

  const cases = await casesDaFrente(d.caseTags);
  const portas = tiers.filter((t) => d.tiers.includes(t.slug));
  const outras = disciplines.filter((o) => o.slug !== d.slug);

  return (
    <>
      <Section spacing="loose">
        <SectionHeader as="h1" eyebrow="Services" title={d.name} description={d.lead} />
        <p className="mt-6 font-mono text-xs uppercase tracking-[0.18em] text-primary-text">
          {d.stages.join(" · ")}
        </p>
        <div className="mt-10 flex flex-wrap gap-4">
          <Button href="/call" size="lg">
            Book a call
          </Button>
          <Button href="/services" size="lg" variant="secondary">
            All services
          </Button>
        </div>
      </Section>

      <Section spacing="tight" className="border-y border-border bg-surface">
        <div className="grid gap-12 md:grid-cols-2">
          <div>
            <h2 className="font-mono text-xs uppercase tracking-[0.18em] text-primary-text">
              What&apos;s included
            </h2>
            <ul className="mt-6 divide-y divide-border border-y border-border">
              {d.includes.map((line) => (
                <li key={line} className="py-4 text-lead">
                  {line}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="font-mono text-xs uppercase tracking-[0.18em] text-primary-text">
              What you walk away with
            </h2>
            <ul className="mt-6 space-y-4">
              {d.outcomes.map((line) => (
                <li key={line} className="flex gap-3 text-lead text-muted text-pretty">
                  <span aria-hidden className="mt-3 size-1.5 shrink-0 rounded-full bg-primary" />
                  {line}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Section>

      {/* ADR-038, ideia 2: a frente lida por quem chega. */}
      <Section spacing="tight" id="for-you">
        <SectionHeader
          eyebrow="For you"
          title={`${d.name}, from where you sit`}
          description="Pick what describes you and we'll show what this front changes in your day."
        />
        <div className="mt-12">
          <PersonaNaFrente frente={d.slug} />
        </div>
      </Section>

      {/* ADR-038, ideia 10: só na frente de Design, onde mora o Design System. */}
      {d.slug === "design" && (
        <Section spacing="tight" id="sketch" className="border-y border-border bg-surface">
          <SectionHeader
            eyebrow="Try it"
            title="Sketch a design system in three words"
            description="Give us three words for your brand and we'll sketch a palette and a type pairing. A taste of what Portinari does properly."
          />
          <div className="mt-12">
            <Simulador />
          </div>
        </Section>
      )}

      {/* ADR-040, ideia 15: mora no Design até a página do serviço de Websites existir. */}
      {d.slug === "design" && (
        <Section spacing="tight" id="wireframe">
          <SectionHeader
            eyebrow="Try it"
            title="Sketch a simple website"
            description="Tell us what the page should do and we'll lay out the sections, in order, written for your business."
          />
          <div className="mt-12">
            <WireframeDeSite />
          </div>
        </Section>
      )}

      <Section spacing="tight">
        <SectionHeader
          eyebrow="What we measure"
          title="Simple has to be proven"
          description="We don't build your product, so our work is judged by how simple it is to use. These are the numbers we track in this front."
        />
        <ul className="mt-12 grid gap-px overflow-hidden rounded-(--radius-card) border border-border bg-border md:grid-cols-3">
          {d.measures.map((line) => (
            <li key={line} className="bg-surface p-6 text-lead text-muted text-pretty">
              {line}
            </li>
          ))}
        </ul>
      </Section>

      {cases.length > 0 && (
        <Section>
          <SectionHeader eyebrow="Work" title="Where we've done this" />
          <div className="mt-12 grid gap-x-6 gap-y-14 md:grid-cols-2">
            {cases.map((item) => (
              <CaseCard key={item.slug} item={item} />
            ))}
          </div>
        </Section>
      )}

      <Section spacing="tight">
        <SectionHeader
          eyebrow="Engagements"
          title="Ways to start"
          description="Scope and investment are agreed on the call, once we understand what you actually need."
        />
        <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {portas.map((t) => (
            <Card key={t.slug} className="flex flex-col">
              <h3 className="text-h3">{t.name}</h3>
              <p className="mt-1 text-sm text-primary-text">{t.cadence}</p>
              <p className="mt-5 flex-1 text-sm leading-relaxed text-muted text-pretty">
                {t.summary}
              </p>
              <p className="mt-6 text-sm text-text">{t.bestFor}</p>
            </Card>
          ))}
        </div>
      </Section>

      <Section>
        <SectionHeader eyebrow="Other services" title="Explore our other fronts" />
        <DisciplineCards items={outras} className="mt-12" />
      </Section>
    </>
  );
}
