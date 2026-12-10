"use client";

import { useState } from "react";
import { Campo } from "@caaju-design/caaju-ui-react";

import { BlocoGerativo } from "./BlocoGerativo";
import { campo, DESIGN, Escolha, FRENTE, PORTE } from "./campos";

/**
 * Ideia 12 — "On your own × with Caáju" (ADR-036). O servidor tem a lista oficial das
 * opções em `lib/gerativo/recursos/comparador.ts`; aqui ficam só os rótulos de tela.
 * Opção que não bater com a lista de lá é recusada com 422.
 */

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
