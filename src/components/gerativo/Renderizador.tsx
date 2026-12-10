"use client";

import Link from "next/link";
import {
  Aviso,
  BolinhasDeProgresso,
  Botao,
  Cartao,
  Etiqueta,
  Indicador,
  Titulo,
} from "@caaju-design/caaju-ui-react";

import type { Bloco, Destino } from "@/lib/gerativo/catalogo";
import { Circulo } from "./Circulo";
import { ETAPAS_EM_ORDEM, Paleta } from "./Paleta";
import { Wireframe } from "./Wireframe";

/**
 * Desenha a resposta do modelo SÓ com componentes do caaju-ui (ADR-036, pedido da Manu).
 *
 * 🔴 Cada `tipo` do catálogo tem um caso aqui, e só um. Bloco de tipo desconhecido não
 *    renderiza nada — a rota já validou com o Zod, então isso só acontece se alguém mudar
 *    o catálogo sem mudar este arquivo, e sumir é melhor que inventar.
 *
 * 🔴 Texto do modelo entra como filho de componente, nunca como HTML. Nada de
 *    `dangerouslySetInnerHTML` neste diretório.
 *
 * ⚠️ O `import type` do catálogo é de propósito: o esquema Zod fica no servidor, e o
 *    navegador recebe só o tipo, que some no build.
 *
 * ⚠️ O caaju-ui vem com CSS Modules (sem camada) e o site é Tailwind (em camadas). Aqui é
 *    uma ilha: os componentes do pacote não recebem classe utilitária, só o layout em volta.
 */

const ROTA: Readonly<Record<Destino, string>> = {
  agendar: "/call#agendar",
  strategy: "/services/strategy",
  design: "/services/design",
  evolution: "/services/evolution",
  work: "/work",
  "how-we-work": "/how-we-work",
};

function UmBloco({ bloco }: { bloco: Bloco }) {
  switch (bloco.tipo) {
    case "titulo":
      return <Titulo nivel={2}>{bloco.texto}</Titulo>;

    case "texto":
      return <p className="max-w-2xl text-base leading-relaxed text-muted">{bloco.texto}</p>;

    case "cartao":
      return (
        <Cartao
          titulo={bloco.titulo}
          tom={bloco.tom}
          acoes={
            bloco.etiquetas.length > 0 ? (
              <span className="flex flex-wrap gap-2">
                {bloco.etiquetas.map((e) => (
                  <Etiqueta key={e}>{e}</Etiqueta>
                ))}
              </span>
            ) : undefined
          }
        >
          <p>{bloco.texto}</p>
        </Cartao>
      );

    case "comparativo":
      return (
        <div className="grid gap-4 md:grid-cols-2">
          {(["a", "b"] as const).map((lado) => (
            <Cartao
              key={lado}
              titulo={lado === "a" ? bloco.rotuloA : bloco.rotuloB}
              tom={lado === "a" ? "secundario" : "destaque"}
            >
              <dl className="grid gap-4">
                {bloco.linhas.map((linha) => (
                  <div key={linha.aspecto}>
                    <dt className="font-mono text-xs uppercase tracking-[0.14em]">{linha.aspecto}</dt>
                    <dd className="mt-1">{lado === "a" ? linha.a : linha.b}</dd>
                  </div>
                ))}
              </dl>
            </Cartao>
          ))}
        </div>
      );

    case "indicadores":
      return (
        <div className="grid gap-4 sm:grid-cols-3">
          {bloco.itens.map((item) => (
            <Indicador key={item.rotulo} rotulo={item.rotulo} valor={item.valor} apoio={item.apoio || undefined} />
          ))}
        </div>
      );

    case "aviso":
      return <Aviso tom="informacao">{bloco.texto}</Aviso>;

    case "acao":
      return (
        <div>
          <Botao como={Link} href={ROTA[bloco.destino]} tom="destaque">
            {bloco.rotulo}
          </Botao>
        </div>
      );

    case "etapas": {
      const indice = ETAPAS_EM_ORDEM.indexOf(bloco.atual);
      return (
        <div className="grid gap-4">
          <BolinhasDeProgresso feitos={indice} total={ETAPAS_EM_ORDEM.length} rotulo={`You're at stage ${indice + 1} of 6: ${bloco.atual}`} />
          <ol className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {bloco.itens.map((item) => (
              <li key={item.etapa}>
                <Cartao
                  titulo={`${ETAPAS_EM_ORDEM.indexOf(item.etapa) + 1}. ${item.etapa}`}
                  tom={item.etapa === bloco.atual ? "destaque" : "secundario"}
                  acoes={item.etapa === bloco.atual ? <Etiqueta>You are here</Etiqueta> : undefined}
                >
                  <p>{item.texto}</p>
                </Cartao>
              </li>
            ))}
          </ol>
        </div>
      );
    }

    case "paleta":
      return <Paleta bloco={bloco} />;

    case "circulo":
      return <Circulo bloco={bloco} />;

    case "wireframe":
      return <Wireframe bloco={bloco} />;

    default:
      return null;
  }
}

export function Renderizador({ blocos }: { blocos: readonly Bloco[] }) {
  return (
    <div className="grid gap-6">
      {blocos.map((bloco, i) => (
        <UmBloco key={`${bloco.tipo}-${i}`} bloco={bloco} />
      ))}
    </div>
  );
}
