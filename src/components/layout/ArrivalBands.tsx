"use client";

/**
 * As faixas de lima entre a página e o rodapé. Referência: as faixas coloridas que a
 * afternow.co mostra quando a rolagem chega no fim, aqui com o branding da Caáju.
 *
 * ⚠️ São folhas empilhadas, igual ao <main>: cada uma rola junto com a página, tem quinas
 *    de baixo e se enfia atrás das quinas da anterior (`-mt` + `pt` do tamanho do raio).
 *    Na ordem de z: página (10) > faixas (9) > rodapé parado (0). Quando a página sobe,
 *    aparecem o lima, depois o clarinho, e só então o preto.
 *
 * 💡 E RECOLHEM. Quando a rolagem bate no fim, as duas sobem e se escondem atrás da
 *    página — o clarinho primeiro, o lima logo depois — e voltam quando a pessoa rola
 *    para cima. É transição por TEMPO disparada no fim, não animação presa à rolagem:
 *    presa à rolagem ela acontecia enquanto a pessoa ainda freava, e ninguém via.
 *
 * ⚠️ O invólucro é preto (`bg-inverted`) de propósito: quando as faixas sobem, o espaço
 *    delas continua no fluxo, e sem fundo apareceria o cinza da página entre a folha e o
 *    rodapé. Preto, ele vira a continuação do rodapé.
 *
 * 🔴 Ficam fora do `<footer>` de propósito. O rodapé é sticky e se revela de baixo para
 *    cima; faixa dentro dele apareceria POR ÚLTIMO, não na chegada.
 */

import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";

/** Folga em px para "chegou no fim": zoom e arredondamento deixam o scroll a 1px do máximo. */
const FOLGA = 4;

const faixa = cn(
  "relative -mt-(--radius-card) box-content h-10 rounded-b-(--radius-card) pt-(--radius-card) md:h-14",
  "transition-transform duration-700 ease-[var(--ease-out-expo)] motion-reduce:transition-none",
);

export function ArrivalBands() {
  const [noFim, setNoFim] = useState(false);

  useEffect(() => {
    let quadro = 0;
    const medir = () => {
      quadro = 0;
      const fim = document.documentElement.scrollHeight - window.innerHeight;
      setNoFim(fim > 0 && window.scrollY >= fim - FOLGA);
    };
    const aoRolar = () => {
      if (!quadro) quadro = requestAnimationFrame(medir);
    };
    medir();
    window.addEventListener("scroll", aoRolar, { passive: true });
    window.addEventListener("resize", aoRolar);
    return () => {
      window.removeEventListener("scroll", aoRolar);
      window.removeEventListener("resize", aoRolar);
      cancelAnimationFrame(quadro);
    };
  }, []);

  return (
    <div aria-hidden="true" className="relative z-[9] -mt-(--radius-card) bg-inverted pt-(--radius-card)">
      {/* Na ida o clarinho sai antes (delay no lima); na volta o lima desce antes. */}
      <div
        className={cn(faixa, "z-[2] bg-primary", noFim ? "-translate-y-full delay-100" : "delay-0")}
      />
      <div
        className={cn(faixa, "z-[1] bg-primary-tenue", noFim ? "-translate-y-[200%] delay-0" : "delay-100")}
      />
    </div>
  );
}
