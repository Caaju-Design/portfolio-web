"use client";

import { Etiqueta } from "@caaju-design/caaju-ui-react";

import type { Bloco } from "@/lib/gerativo/catalogo";

/**
 * Ideia 15 — o wireframe desenhado (ADR-040). Caixas de borda tracejada, rótulo da seção
 * com `Etiqueta` e o texto do modelo como filho, nunca HTML. As barras são desenho.
 */
type Wireframe = Extract<Bloco, { tipo: "wireframe" }>;

const NOME: Record<Wireframe["secoes"][number]["secao"], string> = {
  hero: "Hero",
  prova: "Proof",
  beneficios: "Benefits",
  "como-funciona": "How it works",
  servicos: "Services",
  sobre: "About",
  depoimentos: "Testimonials",
  faq: "FAQ",
  cta: "Call to action",
  contato: "Contact",
};

export function Wireframe({ bloco }: { bloco: Wireframe }) {
  return (
    <figure className="overflow-hidden rounded-(--radius-card) border border-border bg-surface">
      <div aria-hidden className="flex items-center gap-2 border-b border-border px-4 py-3">
        <span className="size-2.5 rounded-full bg-border" />
        <span className="size-2.5 rounded-full bg-border" />
        <span className="size-2.5 rounded-full bg-border" />
      </div>
      <figcaption className="sr-only">Wireframe of the page: {bloco.pagina}</figcaption>
      <ol className="grid gap-3 p-4 md:p-6">
        {bloco.secoes.map((s, i) => (
          <li
            key={`${s.secao}-${i}`}
            className={`grid gap-2 rounded-xl border border-dashed border-border p-4 ${s.secao === "hero" ? "py-8" : ""}`}
          >
            <div>
              <Etiqueta>{NOME[s.secao]}</Etiqueta>
            </div>
            <p className="font-medium text-text">{s.titulo}</p>
            <p className="text-sm text-muted">{s.texto}</p>
            <div aria-hidden className="mt-1 grid gap-1.5">
              <span className="h-2 w-3/4 rounded-full bg-surface-alt" />
              <span className="h-2 w-1/2 rounded-full bg-surface-alt" />
            </div>
          </li>
        ))}
      </ol>
    </figure>
  );
}
