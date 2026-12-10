"use client";

import { useState } from "react";
import { Cartao, SeletorSegmentado } from "@caaju-design/caaju-ui-react";

import type { Bloco } from "@/lib/gerativo/catalogo";

/**
 * Ideia 6 — o Golden Circle desenhado (ADR-039). Trocar de anel é só estado no navegador:
 * nenhuma chamada nova ao modelo (o que valeu do vídeo do Erick Wendel, 09/12).
 *
 * ⚠️ O controle é o `SeletorSegmentado` do caaju-ui (botões com `aria-pressed`). Os anéis
 *    são desenho, `aria-hidden`: quem usa leitor de tela ouve o seletor e o cartão.
 */
type Circulo = Extract<Bloco, { tipo: "circulo" }>;

const ANEIS = [
  { id: "porque", rotulo: "Why · you", titulo: "Why: your reason to exist" },
  { id: "como", rotulo: "How · Caáju", titulo: "How: what we design" },
  { id: "oque", rotulo: "What · your team", titulo: "What: what your team builds" },
] as const;

type Anel = (typeof ANEIS)[number]["id"];

export function Circulo({ bloco }: { bloco: Circulo }) {
  const [ativo, setAtivo] = useState<Anel>("porque");
  const atual = ANEIS.find((a) => a.id === ativo) ?? ANEIS[0];

  // Do anel de fora (what) para o de dentro (why), como no livro.
  const anel = (id: Anel) =>
    `grid place-items-center rounded-full border border-border transition-colors motion-reduce:transition-none ${
      id === ativo ? "bg-primary" : "bg-surface"
    }`;

  return (
    <div className="grid items-center gap-8 md:grid-cols-[minmax(0,16rem)_1fr]">
      <div aria-hidden className={`${anel("oque")} mx-auto aspect-square w-56 md:w-64`}>
        <div className={`${anel("como")} aspect-square w-2/3`}>
          <div className={`${anel("porque")} aspect-square w-1/2`}>
            <span className="font-mono text-xs uppercase tracking-[0.18em] text-text">Why</span>
          </div>
        </div>
      </div>
      <div className="grid gap-4">
        <div className="max-w-full overflow-x-auto">
          <SeletorSegmentado
            rotulo="Ring of the Golden Circle"
            opcoes={ANEIS.map((a) => ({ id: a.id, rotulo: a.rotulo }))}
            ativa={ativo}
            aoTrocar={(v) => setAtivo(v as Anel)}
          />
        </div>
        <Cartao titulo={atual.titulo} tom={ativo === "como" ? "destaque" : "normal"}>
          <p>{bloco[ativo]}</p>
        </Cartao>
      </div>
    </div>
  );
}
