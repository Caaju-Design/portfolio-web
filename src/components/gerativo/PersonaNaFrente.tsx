"use client";

import { useState } from "react";

import { BlocoGerativo } from "./BlocoGerativo";
import { Escolha } from "./campos";

/** Ideia 2 — a frente lida por quem chega (ADR-038). Só escolha fechada, sem texto livre. */
const PERFIS = [
  { id: "developer", rotulo: "Developer" },
  { id: "founder", rotulo: "Founder" },
  { id: "marketing", rotulo: "Marketing" },
  { id: "product", rotulo: "Product" },
];

export function PersonaNaFrente({ frente }: { frente: string }) {
  const [perfil, setPerfil] = useState("founder");
  return (
    <BlocoGerativo
      recurso="persona"
      rotuloDoEnvio="Show me my version"
      entradaDe={(dados) => ({ frente, persona: dados.get("persona") })}
    >
      <Escolha nome="persona" rotulo="I'm a…" opcoes={PERFIS} valor={perfil} aoTrocar={setPerfil} />
    </BlocoGerativo>
  );
}
