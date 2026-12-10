"use client";

import { useState } from "react";
import { Campo } from "@caaju-design/caaju-ui-react";

import { BlocoGerativo } from "./BlocoGerativo";
import { campo, DESIGN, Escolha, FRENTE, PORTE } from "./campos";

/**
 * Ideia 3 — proposta-relâmpago (ADR-037). Mini briefing → escopo visual → card anônimo no
 * Sales do OS, criado pelo servidor antes de o visitante clicar em "Book a call about this".
 * Sem campo de prazo, de propósito (pedido da Manu).
 */
export function Proposta() {
  const [frente, setFrente] = useState("design");
  const [porte, setPorte] = useState("small");
  const [design, setDesign] = useState("nobody");

  return (
    <BlocoGerativo
      recurso="proposta"
      rotuloDoEnvio="Draft my scope"
      entradaDe={(dados) => ({
        frente: dados.get("frente"),
        porte: dados.get("porte"),
        design: dados.get("design"),
        dor: dados.get("dor") ?? "",
        objetivo: dados.get("objetivo") ?? "",
      })}
    >
      <div className="grid gap-6 md:grid-cols-3">
        <Escolha nome="frente" rotulo="What you need" opcoes={FRENTE} valor={frente} aoTrocar={setFrente} />
        <Escolha nome="porte" rotulo="Team size" opcoes={PORTE} valor={porte} aoTrocar={setPorte} />
        <Escolha nome="design" rotulo="Who designs today" opcoes={DESIGN} valor={design} aoTrocar={setDesign} />
      </div>
      <Campo rotulo="What's the problem?" dica="No names, emails or company secrets: it goes to a third-party AI model.">
        {(ligacoes) => (
          <textarea {...ligacoes} name="dor" rows={3} minLength={10} maxLength={500} className={campo}
            placeholder="e.g. Our devs wait on design every sprint and the product feels inconsistent." />
        )}
      </Campo>
      <Campo rotulo="What would success look like? (optional)">
        {(ligacoes) => (
          <textarea {...ligacoes} required={false} name="objetivo" rows={2} maxLength={300} className={campo}
            placeholder="e.g. One shared base the team and our AI agents can build from." />
        )}
      </Campo>
    </BlocoGerativo>
  );
}
