"use client";

import { SeletorSegmentado } from "@caaju-design/caaju-ui-react";

/**
 * Peças de formulário dos blocos gerativos. As opções batem com as listas oficiais do
 * servidor (`lib/gerativo/recursos/comparador.ts`); opção fora delas volta 422.
 *
 * ⚠️ As escolhas são `SeletorSegmentado` do caaju-ui (botões com `aria-pressed` dentro de
 *    um `role="group"` com nome), e o valor vai num `<input type="hidden">` para o
 *    `FormData` enxergar.
 */

export const PORTE = [
  { id: "solo", rotulo: "Just me" },
  { id: "small", rotulo: "2–10" },
  { id: "medium", rotulo: "11–50" },
  { id: "large", rotulo: "50+" },
];
export const DESIGN = [
  { id: "nobody", rotulo: "Nobody" },
  { id: "one-person", rotulo: "One designer" },
  { id: "a-team", rotulo: "A team" },
];
export const FRENTE = [
  { id: "strategy", rotulo: "Strategy" },
  { id: "design", rotulo: "Design" },
  { id: "evolution", rotulo: "Evolution" },
];

export const campo =
  "w-full rounded-xl border border-border bg-surface-alt px-4 py-3 text-sm text-text " +
  "placeholder:text-subtle focus:border-inverted focus:outline-none";

export function Escolha({
  nome,
  rotulo,
  opcoes,
  valor,
  aoTrocar,
}: {
  nome: string;
  rotulo: string;
  opcoes: { id: string; rotulo: string }[];
  valor: string;
  aoTrocar: (v: string) => void;
}) {
  return (
    <div className="grid gap-2">
      <span className="text-sm text-muted" aria-hidden="true">
        {rotulo}
      </span>
      <div className="max-w-full overflow-x-auto">
        <SeletorSegmentado rotulo={rotulo} opcoes={opcoes} ativa={valor} aoTrocar={aoTrocar} />
      </div>
      <input type="hidden" name={nome} value={valor} />
    </div>
  );
}

