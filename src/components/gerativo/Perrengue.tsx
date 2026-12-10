"use client";

import { Campo } from "@caaju-design/caaju-ui-react";

import { BlocoGerativo } from "./BlocoGerativo";
import { campo } from "./campos";

/** Ideia 1 — "Tell us what's going wrong" (ADR-037). Uma frase de dor, a frente que resolve. */
export function Perrengue() {
  return (
    <BlocoGerativo
      recurso="perrengue"
      rotuloDoEnvio="Show me where you'd start"
      entradaDe={(dados) => ({ dor: dados.get("dor") ?? "" })}
    >
      <Campo
        rotulo="What's going wrong with your product?"
        dica="A sentence or two is plenty. No names, emails or company secrets: it goes to a third-party AI model."
      >
        {(ligacoes) => (
          <textarea {...ligacoes} name="dor" rows={3} minLength={10} maxLength={400} className={campo}
            placeholder="e.g. Every release makes the app more confusing and support tickets keep growing." />
        )}
      </Campo>
    </BlocoGerativo>
  );
}
