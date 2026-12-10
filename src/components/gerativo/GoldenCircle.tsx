"use client";

import { Campo } from "@caaju-design/caaju-ui-react";

import { BlocoGerativo } from "./BlocoGerativo";
import { campo } from "./campos";

/** Ideia 6 — o Golden Circle da ideia do visitante (ADR-039). */
export function GoldenCircle() {
  return (
    <BlocoGerativo
      recurso="circulo"
      rotuloDoEnvio="Draw my circle"
      entradaDe={(dados) => ({ ideia: dados.get("ideia") ?? "" })}
    >
      <Campo
        rotulo="What's your product idea, in a sentence?"
        dica="No names, emails or company secrets: it goes to a third-party AI model."
      >
        {(ligacoes) => (
          <textarea {...ligacoes} name="ideia" rows={3} minLength={10} maxLength={300} className={campo}
            placeholder="e.g. An app that helps small clinics stop losing patients to no-shows." />
        )}
      </Campo>
    </BlocoGerativo>
  );
}
