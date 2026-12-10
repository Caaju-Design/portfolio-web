"use client";

import { useState } from "react";
import { Campo } from "@caaju-design/caaju-ui-react";

import { BlocoGerativo } from "./BlocoGerativo";
import { campo, Escolha } from "./campos";

/** Ideia 13 — as seis etapas lidas para o caso do visitante (ADR-038). */
const ONDE = [
  { id: "Investigate", rotulo: "Just an idea" },
  { id: "Discover", rotulo: "Validating" },
  { id: "Structure", rotulo: "Planning" },
  { id: "Design", rotulo: "Designing" },
  { id: "Enable", rotulo: "Building" },
  { id: "Evolve", rotulo: "Live" },
];

export function Roadmap() {
  const [atual, setAtual] = useState("Discover");
  return (
    <BlocoGerativo
      recurso="roadmap"
      rotuloDoEnvio="Map my road"
      entradaDe={(dados) => ({ atual: dados.get("atual"), contexto: dados.get("contexto") ?? "" })}
    >
      <Escolha nome="atual" rotulo="Where's your product today?" opcoes={ONDE} valor={atual} aoTrocar={setAtual} />
      <Campo rotulo="Anything we should know? (optional)" dica="No names or company secrets: it goes to a third-party AI model.">
        {(ligacoes) => (
          <input {...ligacoes} required={false} name="contexto" maxLength={280} className={campo}
            placeholder="e.g. B2B SaaS, live for a year, churn is creeping up." />
        )}
      </Campo>
    </BlocoGerativo>
  );
}
