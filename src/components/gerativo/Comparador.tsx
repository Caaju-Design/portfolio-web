"use client";

import { useState } from "react";
import { Campo, SeletorSegmentado } from "@caaju-design/caaju-ui-react";

import { BlocoGerativo } from "./BlocoGerativo";

/**
 * Ideia 12 — "On your own × with Caáju" (ADR-036). O servidor tem a lista oficial das
 * opções em `lib/gerativo/recursos/comparador.ts`; aqui ficam só os rótulos de tela.
 * Opção que não bater com a lista de lá é recusada com 422.
 *
 * ⚠️ As escolhas são `SeletorSegmentado` do caaju-ui (botões com `aria-pressed` dentro de
 *    um `role="group"` com nome), e o valor vai num `<input type="hidden">` para o
 *    `FormData` enxergar.
 */

const PORTE = [
  { id: "solo", rotulo: "Just me" },
  { id: "small", rotulo: "2–10" },
  { id: "medium", rotulo: "11–50" },
  { id: "large", rotulo: "50+" },
];
const DESIGN = [
  { id: "nobody", rotulo: "Nobody" },
  { id: "one-person", rotulo: "One designer" },
  { id: "a-team", rotulo: "A team" },
];
const FRENTE = [
  { id: "strategy", rotulo: "Strategy" },
  { id: "design", rotulo: "Design" },
  { id: "evolution", rotulo: "Evolution" },
];

const campo =
  "w-full rounded-xl border border-border bg-surface-alt px-4 py-3 text-sm text-text " +
  "placeholder:text-subtle focus:border-inverted focus:outline-none";

function Escolha({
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

export function Comparador() {
  const [porte, setPorte] = useState("small");
  const [design, setDesign] = useState("nobody");
  const [frente, setFrente] = useState("design");

  return (
    <BlocoGerativo
      recurso="comparador"
      rotuloDoEnvio="Compare the two paths"
      entradaDe={(dados) => ({
        porte: dados.get("porte"),
        design: dados.get("design"),
        frente: dados.get("frente"),
        contexto: dados.get("contexto") ?? "",
      })}
    >
      <div className="grid gap-6 md:grid-cols-3">
        <Escolha nome="porte" rotulo="Team size" opcoes={PORTE} valor={porte} aoTrocar={setPorte} />
        <Escolha nome="design" rotulo="Who designs today" opcoes={DESIGN} valor={design} aoTrocar={setDesign} />
        <Escolha nome="frente" rotulo="What you need" opcoes={FRENTE} valor={frente} aoTrocar={setFrente} />
      </div>
      {/* ⚠️ `obrigatorio` fica no padrão e o `required` é desligado no controle: com
          `obrigatorio={false}` o Campo escreve "Opcional", em português, num site em inglês. */}
      <Campo
        rotulo="Anything else we should know? (optional)"
        dica="No names, emails or company secrets, please. It goes to a third-party AI model."
      >
        {(ligacoes) => (
          <textarea {...ligacoes} required={false} name="contexto" rows={3} maxLength={280} className={campo}
            placeholder="e.g. We ship every week and the UI keeps drifting." />
        )}
      </Campo>
    </BlocoGerativo>
  );
}
