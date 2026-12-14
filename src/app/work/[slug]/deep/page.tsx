import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";

import { adminDb } from "@/lib/firebase/admin";
import { avaliarAcesso } from "@/lib/acesso/avaliar";
import { politicaDoCase } from "@/lib/acesso/politica";
import { AcessoEmEspera } from "./AcessoEmEspera";
import { logAccess } from "@/lib/audit";
import { Section, SectionHeader } from "@/components/ui/Section";
import { CasoNoSeuSetor } from "@/components/gerativo/CasoNoSeuSetor";

/**
 * A AUTORIDADE DE SEGURANÇA MORA AQUI.
 *
 * O proxy.ts só põe cabeçalhos. Aqui `avaliarAcesso` confere, no servidor, a
 * prova que o modo do case exige (ADR-043: livre, magic-link, senha ou
 * aprovação pelo Sales) e SÓ ENTÃO buscamos o conteúdo. Nada restrito é lido
 * do banco antes disso.
 *
 * Retornamos notFound() em vez de 403 de propósito: 403 confirmaria que o
 * case existe, permitindo enumeração. 404 não confirma nada.
 *
 * Case publicado sem prova suficiente vai para o gate, não 404: a existência
 * dele já é pública em /work. Pedido em aprovação mostra "aguardando".
 */

export const runtime = "nodejs";
export const dynamic = "force-dynamic"; // jamais estático, jamais cacheado

export const metadata: Metadata = {
  robots: { index: false, follow: false, nocache: true },
};

export default async function DeepCasePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  // ADR-043: o modo vem do Sales (ou do `deepAccess` do seed, se o Sales ainda não disse
  // nada). Case inexistente, rascunho ou sem camada privada: 404, igual para todos.
  const politica = await politicaDoCase(slug);
  if (!politica || politica.modo === "sem-material") notFound();

  const veredito = await avaliarAcesso(slug, politica);

  if (veredito.tipo === "entrar") {
    // A existencia do case ja e publica em /work (selo "Client access"). Mandar para o gate
    // diz o mesmo que o card, e o gate mostra o formulario certo para o modo do case.
    redirect(`/access?next=/work/${slug}/deep`);
  }
  if (veredito.tipo === "aguardando" || veredito.tipo === "negado") {
    return <AcessoEmEspera tipo={veredito.tipo} />;
  }

  // SÓ AGORA o documento completo (com o material restrito) é lido.
  const snap = await adminDb().collection("cases").doc(slug).get();
  const data = snap.data();
  if (!data) notFound();

  await logAccess({
    action: "viewed",
    email: veredito.quem || "anonymous",
    caseSlug: slug,
    reason: veredito.via,
  });

  const viewer = veredito.quem;
  const livre = veredito.via === "livre";

  return (
    <div className="relative">
      {/* Watermark nominal. Não impede print — faz o print carregar o nome
          de quem vazou. Controle de dissuasão, não de prevenção. */}
      {!livre && <div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-40 select-none overflow-hidden opacity-[0.045]"
      >
        <div className="flex h-full w-full flex-wrap content-start gap-x-16 gap-y-24 p-10 text-xs -rotate-12">
          {Array.from({ length: 120 }).map((_, i) => (
            <span key={i} className="whitespace-nowrap">
              {viewer} · {new Date().toISOString().slice(0, 10)}
            </span>
          ))}
        </div>
      </div>}

      <Section spacing="loose">
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-primary-text">
          {livre ? "Full case" : `Confidential · ${viewer}`}
        </p>
        <h1 className="mt-4 text-h1">{data.title as string}</h1>
        <p className="mt-5 max-w-2xl text-lead text-muted text-pretty">
          {data.headline as string}
        </p>

        <div className="mt-16 space-y-10">
          {/* Renderização dos deepBlocks entra aqui, em Server Component.
              O conteúdo NUNCA é passado como prop para Client Component. */}
          <p className="text-muted">
            Deep content blocks render here once the Firestore seed is in place.
          </p>
        </div>

        {/* ADR-039 (ideia 5): o case lido para o setor de quem destravou. Só os campos do
            card PÚBLICO de /work viram prop; nada de `deepBlocks` aqui, nunca. */}
        <div className="mt-20" id="your-sector">
          <SectionHeader
            eyebrow="Your turn"
            title="What would this look like in your sector?"
            description="Pick your sector. We only send the public summary of this case to the AI model, never the private material on this page."
          />
          <div className="mt-10">
            <CasoNoSeuSetor
              resumo={{
                slug,
                titulo: String(data.title ?? ""),
                setorDoCaso: String(data.industry ?? ""),
                manchete: String(data.headline ?? ""),
                entregas: Array.isArray(data.delivered)
                  ? (data.delivered as unknown[]).map(String).slice(0, 6)
                  : Array.isArray(data.services)
                    ? (data.services as unknown[]).map(String).slice(0, 6)
                    : [],
              }}
            />
          </div>
        </div>

        {!livre && (
          <p className="mt-20 border-t border-border pt-8 text-xs text-subtle">
            This material is shared under NDA. Your access was logged on{" "}
            {new Date().toLocaleDateString("en-GB")}. Please do not redistribute.
          </p>
        )}
      </Section>
    </div>
  );
}
