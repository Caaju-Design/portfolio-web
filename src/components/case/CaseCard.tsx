import Link from "next/link";

import { Badge } from "@/components/ui/Badge";
import type { CaseSummary } from "@/lib/cases";
import { cn } from "@/lib/cn";

/**
 * Card de case no /work, guiado pela imagem. Referência: os cards da afternow.co, onde o
 * hover mostra em pílulas o que foi feito no projeto.
 *
 * ⚠️ O que aparece nas pílulas vem de `delivered`. Sem ele, cai no `role` quebrado nas
 *    vírgulas ("Art direction, UX, engineering"), que todo case já tem — card nenhum fica
 *    sem pílula por falta de campo novo no Firestore.
 *
 * 💡 Hover só existe com mouse: em tela de toque (`hover: none`) as pílulas ficam sempre à
 *    vista, senão o celular nunca veria o que foi feito.
 *
 * 💡 A entrada no scroll é `animation-timeline: view()` (globals.css, `case-entra`), sem JS.
 *    Navegador sem suporte mostra o card parado, e com movimento reduzido também.
 */
export function CaseCard({ item }: { readonly item: CaseSummary }) {
  const entregas =
    item.delivered && item.delivered.length > 0
      ? item.delivered
      : item.role.split(",").map((r) => r.trim()).filter(Boolean);

  return (
    <Link href={`/work/${item.slug}`} className="case-entra group block">
      <div className="relative aspect-[4/3] overflow-hidden rounded-(--radius-card) bg-inverted">
        {item.cover ? (
          // <img> como nos blocos do case (Blocks.tsx): os arquivos já saem em webp no tamanho certo.
          <img
            src={item.cover.src}
            alt={item.cover.alt}
            loading="lazy"
            className="size-full object-cover transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:scale-[1.04] motion-reduce:transition-none"
          />
        ) : (
          <p
            aria-hidden="true"
            className="flex size-full items-end p-8 font-display text-4xl font-semibold leading-none tracking-tight text-on-inverted"
          >
            {item.title}
          </p>
        )}

        <ul className="absolute left-5 top-5 flex flex-col items-start gap-2">
          {entregas.map((e, i) => (
            <li
              key={e}
              style={{ transitionDelay: `${i * 50}ms` }}
              className={cn(
                "rounded-button bg-surface/85 px-4 py-2 font-mono text-xs uppercase tracking-[0.08em] text-text backdrop-blur-sm",
                "transition-[transform,opacity] duration-[var(--duracao-transicao)] ease-[var(--curva-suave)] motion-reduce:transition-none",
                "[@media(hover:hover)]:-translate-x-3 [@media(hover:hover)]:opacity-0",
                "[@media(hover:hover)]:group-hover:translate-x-0 [@media(hover:hover)]:group-hover:opacity-100",
                "[@media(hover:hover)]:group-focus-visible:translate-x-0 [@media(hover:hover)]:group-focus-visible:opacity-100",
              )}
            >
              {e}
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-5 flex items-center gap-2">
        <Badge>{item.industry.replace(/-/g, " ")}</Badge>
        {item.deepAccess === "gated" && <Badge tone="strong">Client access</Badge>}
      </div>

      <h2 className="mt-4 text-h3 transition-colors group-hover:text-primary-text">{item.title}</h2>
      <p className="mt-2 text-sm leading-relaxed text-muted text-pretty">{item.headline}</p>

      {item.signals?.[0] && (
        <p className="mt-4 font-display text-lg leading-tight">{item.signals[0].value}</p>
      )}

      <p className="mt-4 text-xs text-subtle">
        {item.year} · {item.duration}
      </p>
    </Link>
  );
}
