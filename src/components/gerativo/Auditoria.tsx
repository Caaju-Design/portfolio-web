"use client";

import { useState } from "react";
import { Campo } from "@caaju-design/caaju-ui-react";

import { BlocoGerativo } from "./BlocoGerativo";
import { campo, DESIGN, Escolha, PORTE } from "./campos";

/**
 * Ideia 7 — auditoria-relâmpago por URL (ADR-040). O resultado entra no card de lead do
 * Sales do OS: no desta aba (se a proposta já criou um) ou num novo, anônimo.
 */
export function Auditoria() {
  const [porte, setPorte] = useState("small");
  const [design, setDesign] = useState("nobody");
  return (
    <BlocoGerativo
      recurso="auditoria"
      rotuloDoEnvio="Audit my page"
      anexarLead
      entradaDe={(dados) => ({ url: dados.get("url") ?? "", porte: dados.get("porte"), design: dados.get("design") })}
    >
      <Campo
        rotulo="Your website's address"
        dica="A public page starting with https. We read its text once, from our server, and keep only the summary."
      >
        {(ligacoes) => (
          <input {...ligacoes} name="url" type="url" inputMode="url" autoComplete="url" maxLength={300}
            className={campo} placeholder="https://yourcompany.com" />
        )}
      </Campo>
      <Escolha nome="porte" rotulo="Team size" opcoes={PORTE} valor={porte} aoTrocar={setPorte} />
      <Escolha nome="design" rotulo="Who designs today?" opcoes={DESIGN} valor={design} aoTrocar={setDesign} />
    </BlocoGerativo>
  );
}
