import type { Metadata } from "next";
import { Section } from "@/components/ui/Section";
import { redirect } from "next/navigation";

import { politicaDoCase } from "@/lib/acesso/politica";
import { AccessForm } from "./AccessForm";
import { SenhaForm } from "./SenhaForm";

export const metadata: Metadata = {
  title: "Request access",
  robots: { index: false, follow: false },
};

export default async function AccessPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;

  // Extrai o slug do path pedido: /work/<slug>/deep
  const caseSlug = next?.match(/^\/work\/([a-z0-9-]{1,80})\/deep$/)?.[1] ?? "";

  // ADR-043: o formulário depende do modo que o Sales definiu para o case. Slug que não
  // existe cai no formulário de e-mail, como sempre: o gate não confirma se o case existe.
  const politica = caseSlug ? await politicaDoCase(caseSlug) : null;
  const modo = politica?.modo ?? "magic-link";
  if (modo === "livre") redirect(`/work/${caseSlug}/deep`);

  return (
    <Section spacing="loose">
      <div className="mx-auto max-w-lg">
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-primary-text">
          Confidential material
        </p>
        <h1 className="mt-4 text-h1 text-balance">This case study goes deeper</h1>
        <p className="mt-5 text-lead text-muted text-pretty">
          The full breakdown — artefacts, final screens, decisions and the client&apos;s own
          words — is client material under NDA. I keep it behind a named link and log every
          access, because that&apos;s what those agreements require.
        </p>
        <p className="mt-4 text-sm text-subtle">
          {modo === "senha"
            ? "This one is shared with a password. If you were given one, enter it below."
            : modo === "aprovacao"
              ? "Confirm your email with a link, valid for 15 minutes. Then I review each request by hand before the case opens."
              : "No password to share around. You get a link tied to your address, valid for 15 minutes."}
        </p>

        <div className="mt-10">
          {modo === "senha" ? <SenhaForm caseSlug={caseSlug} /> : <AccessForm caseSlug={caseSlug} />}
        </div>
      </div>
    </Section>
  );
}
