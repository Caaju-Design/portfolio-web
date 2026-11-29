import { Button } from "@/components/ui/Button";
import { DisciplineCards } from "@/components/sections/DisciplineCards";
import { Section, SectionHeader } from "@/components/ui/Section";
import { disciplines } from "@/content/disciplines";

/** As três frentes da Caáju na home (ADR-033). Os formatos de contrato ficam em /services. */
export function Services() {
  return (
    <Section id="services">
      <SectionHeader
        eyebrow="What we do"
        title="Strategy, design and evolution"
        description="We don't write your code. We make what your team builds simple to use, from the first question to the version after launch, and we measure it at every step."
      />

      <DisciplineCards items={disciplines} className="mt-12" />

      <div className="mt-10 flex flex-wrap items-center gap-4">
        <Button href="/services" variant="secondary">
          Ways to work with us
        </Button>
        <p className="text-sm text-muted">
          Sprints, projects and monthly partnerships · scope agreed on the call.
        </p>
      </div>
    </Section>
  );
}
