"use client";

import { Campo } from "@caaju-design/caaju-ui-react";

import { BlocoGerativo } from "./BlocoGerativo";
import { campo } from "./campos";

/** Ideia 10 — simulador de Design System (ADR-038): três adjetivos, uma paleta e uma prévia. */
export function Simulador() {
  return (
    <BlocoGerativo
      recurso="simulador"
      rotuloDoEnvio="Sketch my system"
      entradaDe={(dados) => ({ adjetivos: [dados.get("a1"), dados.get("a2"), dados.get("a3")] })}
    >
      <fieldset className="grid gap-4">
        <legend className="mb-2 text-sm text-muted">Three words for your brand</legend>
        <div className="grid gap-4 sm:grid-cols-3">
          {(["a1", "a2", "a3"] as const).map((nome, i) => (
            <Campo key={nome} rotulo={`Word ${i + 1}`}>
              {(ligacoes) => (
                <input {...ligacoes} name={nome} minLength={2} maxLength={24} className={campo}
                  placeholder={["calm", "precise", "warm"][i]} />
              )}
            </Campo>
          ))}
        </div>
      </fieldset>
    </BlocoGerativo>
  );
}
