"use client";

import { AmostraDeToken, Cartao, Etiqueta } from "@caaju-design/caaju-ui-react";

import { ETAPAS, type Bloco } from "@/lib/gerativo/catalogo";

/**
 * O bloco `paleta` do simulador de Design System (ideia 10, ADR-038).
 *
 * ⚠️ As cores aqui são DADO do visitante, vindas do modelo e validadas como `#rrggbb` pelo
 *    Zod no servidor — a mesma exceção do `AmostraDeToken` do caaju-ui, que também pinta
 *    com `style` a cor de cliente. A cor do SITE continua só nos tokens.
 *
 * O contraste texto × fundo é medido aqui (WCAG 2.x) e dito em palavra, não só em cor.
 */

export const ETAPAS_EM_ORDEM: readonly string[] = ETAPAS;

type Paleta = Extract<Bloco, { tipo: "paleta" }>;

/** Pilhas de fonte que o sistema já tem: nada é baixado de terceiro. */
const PILHA: Record<Paleta["fonteTitulo"], { rotulo: string; css: string }> = {
  geometrica: { rotulo: "Geometric sans", css: "'Futura', 'Century Gothic', 'Avenir Next', ui-sans-serif, sans-serif" },
  humanista: { rotulo: "Humanist sans", css: "'Segoe UI', 'Gill Sans', 'Optima', ui-sans-serif, sans-serif" },
  grotesca: { rotulo: "Grotesque", css: "'Helvetica Neue', 'Arial', ui-sans-serif, sans-serif" },
  serifada: { rotulo: "Serif", css: "'Iowan Old Style', 'Georgia', 'Times New Roman', ui-serif, serif" },
  slab: { rotulo: "Slab serif", css: "'Rockwell', 'Roboto Slab', 'Courier New', ui-serif, serif" },
  mono: { rotulo: "Monospace", css: "ui-monospace, 'SF Mono', 'Menlo', 'Consolas', monospace" },
};

function luminancia(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contraste(a: string, b: string): number {
  const [l1, l2] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

const HEX = /^#[0-9a-fA-F]{6}$/;

export function Paleta({ bloco }: { bloco: Paleta }) {
  const cor = (papel: string, reserva: string) => {
    const achada = bloco.cores.find((c) => c.papel === papel)?.hex;
    return achada && HEX.test(achada) ? achada : reserva;
  };
  const fundo = cor("fundo", "#ffffff");
  const texto = cor("texto", "#111111");
  const primaria = cor("primaria", texto);
  const razao = contraste(texto, fundo);
  const corDoBotao = contraste("#ffffff", primaria) >= contraste("#111111", primaria) ? "#ffffff" : "#111111";

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Cartao
        titulo={bloco.nome}
        acoes={<Etiqueta tom={razao >= 4.5 ? "destaque" : "neutro"}>{razao >= 4.5 ? `Text AA · ${razao.toFixed(1)}:1` : `Low contrast · ${razao.toFixed(1)}:1`}</Etiqueta>}
      >
        <ul className="grid gap-3">
          {bloco.cores.map((c) => (
            <li key={`${c.papel}-${c.hex}`} className="flex items-center justify-between gap-4">
              <span>
                {c.nome} <span className="text-muted">· {c.papel}</span>
              </span>
              <AmostraDeToken tipo="color" valor={HEX.test(c.hex) ? c.hex : "#000000"} />
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-muted">
          Headings: {PILHA[bloco.fonteTitulo].rotulo} · Body: {PILHA[bloco.fonteTexto].rotulo}
        </p>
        <p className="mt-4">{bloco.porque}</p>
      </Cartao>

      {/* A prévia: o "cartão" do visitante com as cores e fontes dele. É ilustração, por
          isso fica fora da árvore de acessibilidade como componente; o texto é lido. */}
      <div className="rounded-(--radius-card) border border-border p-8" style={{ background: fundo, color: texto }}>
        <p className="text-sm" style={{ fontFamily: PILHA[bloco.fonteTexto].css }}>Preview</p>
        <p className="mt-3 text-3xl font-semibold leading-tight" style={{ fontFamily: PILHA[bloco.fonteTitulo].css }}>
          {bloco.nome}
        </p>
        <p className="mt-4 leading-relaxed" style={{ fontFamily: PILHA[bloco.fonteTexto].css }}>
          This is how a paragraph would read in your product, at the size people actually use.
        </p>
        <span
          className="mt-6 inline-block rounded-full px-5 py-2 text-sm font-medium"
          style={{ background: primaria, color: corDoBotao, fontFamily: PILHA[bloco.fonteTexto].css }}
        >
          Primary action
        </span>
      </div>
    </div>
  );
}
