"use client";

import { useState } from "react";
import { Campo } from "@caaju-design/caaju-ui-react";

import { BlocoGerativo } from "./BlocoGerativo";
import { campo, Escolha } from "./campos";

/** Ideia 15 — wireframe de site simples (ADR-040). */
const SITE = [
  { id: "institutional", rotulo: "Company site" },
  { id: "landing", rotulo: "Landing page" },
];
const OBJETIVO = [
  { id: "leads", rotulo: "Get leads" },
  { id: "call", rotulo: "Book calls" },
  { id: "signup", rotulo: "Sign-ups" },
  { id: "inform", rotulo: "Explain" },
];

export function WireframeDeSite() {
  const [site, setSite] = useState("institutional");
  const [objetivo, setObjetivo] = useState("leads");
  return (
    <BlocoGerativo
      recurso="wireframe"
      rotuloDoEnvio="Sketch my page"
      entradaDe={(dados) => ({ site: dados.get("site"), objetivo: dados.get("objetivo"), negocio: dados.get("negocio") ?? "" })}
    >
      <Escolha nome="site" rotulo="What kind of site?" opcoes={SITE} valor={site} aoTrocar={setSite} />
      <Escolha nome="objetivo" rotulo="What should the page do?" opcoes={OBJETIVO} valor={objetivo} aoTrocar={setObjetivo} />
      <Campo rotulo="Your business, in a sentence" dica="No names or company secrets: it goes to a third-party AI model.">
        {(ligacoes) => (
          <input {...ligacoes} name="negocio" minLength={5} maxLength={200} className={campo}
            placeholder="e.g. A physiotherapy clinic in Botafogo for runners." />
        )}
      </Campo>
    </BlocoGerativo>
  );
}
