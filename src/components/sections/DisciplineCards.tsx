import Link from "next/link";

import type { Discipline } from "@/content/disciplines";
import { cn } from "@/lib/cn";

/**
 * Os cards das frentes de serviço, lado a lado: título em cima, parágrafo embaixo, como os serviços
 * da afternow.co. Servem à visão geral de /services e ao "Other services" do fim de cada
 * página de frente.
 *
 * 💡 No hover o cartão inteiro vira preto (`inverted`) e a seta entra. Muda a SUPERFÍCIE,
 *    não a posição — mesma regra do `Card`.
 */
export function DisciplineCards({
  items,
  className,
}: {
  readonly items: readonly Discipline[];
  readonly className?: string;
}) {
  return (
    <ul
      className={cn(
        "grid gap-3 sm:grid-cols-2",
        // Três frentes (ou seis) em fileiras de três; cinco cabem numa linha só.
        { 2: "", 3: "lg:grid-cols-3", 5: "lg:grid-cols-5", 6: "lg:grid-cols-3" }[items.length] ?? "lg:grid-cols-4",
        className,
      )}
    >
      {items.map((d) => (
        <li key={d.slug}>
          <Link
            href={`/services/${d.slug}`}
            className="group flex h-full min-h-72 flex-col justify-between rounded-(--radius-card) bg-surface p-6 shadow-(--sombra-cartao) transition-colors duration-[var(--duracao-transicao)] ease-[var(--curva-suave)] hover:bg-inverted hover:text-on-inverted lg:min-h-80"
          >
            <span className="flex items-start justify-between gap-3">
              <span className="font-display text-xl font-medium">{d.name}</span>
              <span
                aria-hidden="true"
                className="flex size-8 shrink-0 items-center justify-center rounded-button bg-primary text-on-primary opacity-0 transition-opacity group-hover:opacity-100 motion-reduce:transition-none"
              >
                →
              </span>
            </span>
            <span className="mt-10 text-sm leading-relaxed text-muted text-pretty group-hover:text-on-inverted-muted">
              {d.summary}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
