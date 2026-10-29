import type { Metadata } from "next";
import { CaseCard } from "@/components/case/CaseCard";
import { Section, SectionHeader } from "@/components/ui/Section";
import { listCases } from "@/lib/cases";

/**
 * ISR: HTML servido do CDN, regenerado a cada hora.
 *
 * Estática pura exigiria redeploy para um case novo aparecer. Dinâmica cobraria
 * uma leitura do Firestore por visita, na página de maior tráfego, para um
 * conteúdo que muda raramente. Uma hora é o meio-termo: publicou, aparece.
 *
 * Efeito colateral aceito: o build continua consultando o Firestore para gerar
 * a primeira versão. Se o banco estiver indisponível, o deploy falha — ver
 * ADR-023. A saída de emergência é trocar esta linha por
 * `export const dynamic = "force-dynamic"`.
 */
export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Work",
  description:
    "Selected product design work for enterprise and B2B SaaS teams — design systems, discovery and product leadership.",
  alternates: { canonical: "/work" },
};

export default async function WorkPage() {
  const cases = await listCases();

  return (
    <Section spacing="loose">
      <SectionHeader
        as="h1"
        eyebrow="Selected work"
        title="Fewer cases, told properly"
        description="A few engagements worth reading in full, rather than a gallery of thumbnails. Each one shows the decisions, not just the screens."
      />

      <div className="mt-16 grid gap-x-6 gap-y-14 md:grid-cols-2">
        {cases.map((item) => (
          <CaseCard key={item.slug} item={item} />
        ))}
      </div>

      {cases.length === 0 && (
        <p className="mt-16 text-muted">No published cases yet.</p>
      )}
    </Section>
  );
}
