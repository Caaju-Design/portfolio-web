import { Hero } from "@/components/sections/Hero";
import { ProofBar } from "@/components/sections/ProofBar";
import { Problem } from "@/components/sections/Problem";
import { Services } from "@/components/sections/Services";
import { Testimonials } from "@/components/sections/Testimonials";
import { FinalCta } from "@/components/sections/FinalCta";
import { Perrengue } from "@/components/gerativo/Perrengue";
import { Section, SectionHeader } from "@/components/ui/Section";

/**
 * Ordem das seções = sequência de vendas (ver sitemap.md §3).
 * Não reordenar sem motivo comercial.
 * Pendentes: Selected work, How engagements work, About teaser, Writing teaser.
 */
export default function HomePage() {
  return (
    <>
      <Hero />
      <ProofBar />
      <Problem />
      {/* ADR-037: logo depois do problema genérico, o visitante conta o dele. Não mexe na
          ordem de vendas: é a mesma seção do problema, agora com a voz de quem chega. */}
      <Section spacing="tight" id="whats-wrong">
        <SectionHeader
          eyebrow="Your turn"
          title="Tell us what's going wrong"
          description="Describe it in a sentence and we'll show you where we'd start."
        />
        <div className="mt-12">
          <Perrengue />
        </div>
      </Section>
      <Services />
      <Testimonials />
      <FinalCta />
    </>
  );
}
