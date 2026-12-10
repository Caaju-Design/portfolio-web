"use client";

import { useState } from "react";

import { ROTULO_DO_SETOR, SETORES } from "@/lib/gerativo/setores";
import { BlocoGerativo } from "./BlocoGerativo";
import { Escolha } from "./campos";

/**
 * Ideia 5 — o case lido para o setor de quem destravou (ADR-039).
 *
 * 🔴 `resumo` é SÓ o que o card público de `/work` já mostra. O conteúdo sob NDA não entra
 *    como prop aqui, nunca (ver o comentário em `work/[slug]/deep/page.tsx`).
 */
export type ResumoPublico = { slug: string; titulo: string; setorDoCaso: string; manchete: string; entregas: string[] };

const OPCOES = SETORES.map((s) => ({ id: s, rotulo: ROTULO_DO_SETOR[s] }));

export function CasoNoSeuSetor({ resumo }: { resumo: ResumoPublico }) {
  const [setor, setSetor] = useState<string>("saas");
  return (
    <BlocoGerativo
      recurso="setor"
      rotuloDoEnvio="Read it for my sector"
      entradaDe={(dados) => ({ ...resumo, setor: dados.get("setor") })}
    >
      <Escolha nome="setor" rotulo="Your sector" opcoes={OPCOES} valor={setor} aoTrocar={setSetor} />
    </BlocoGerativo>
  );
}
