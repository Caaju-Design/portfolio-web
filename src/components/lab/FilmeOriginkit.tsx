"use client";

/**
 * O fundo da tela de entrada do PORTINARI de hoje: o "Prism Film" da Originkit. (ADR-032)
 *
 * Cópia do `apps/studio/components/entrada/FilmeDePrisma.tsx` do Portinari, que só escolhe as
 * PROPS do componente de lá. Mudanças: o nome (aqui já existe o `FilmeDePrisma` próprio, que o
 * Juca usa), o `.module.css` virou classe Tailwind, e o import aponta para o alias
 * `@originkit/prism-film`.
 *
 * 🔴 O ALIAS É A TRAVA DA LICENÇA. No repositório privado ele resolve para
 *    `src/vendor/originkit/prism-film.tsx`; no espelho público, onde esse diretório não existe,
 *    para `components/lab/reserva-originkit/` (o filme próprio). Ver `next.config.ts` e `vitrine.yml`.
 *
 * O resto é do Portinari: as cores vêm do tema (`--cor-destaque` e `--fundo-do-filme`), e com
 * `prefers-reduced-motion` o filme para.
 */

import { useEffect, useRef, useState } from "react";
import PrismFilm from "@originkit/prism-film";

/** `#rgb`, `#rrggbb` ou `rgb(r, g, b)` → [0..1]×3. `null` quando não reconhece. */
function corDoCss(valor: string): readonly [number, number, number] | null {
  const v = valor.trim();
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(v);
  if (hex !== null) {
    const h = hex[1]!.length === 3 ? [...hex[1]!].map((c) => c + c).join("") : hex[1]!;
    return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as unknown as readonly [number, number, number];
  }
  const rgb = /^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/i.exec(v);
  if (rgb !== null) return [Number(rgb[1]) / 255, Number(rgb[2]) / 255, Number(rgb[3]) / 255];
  return null;
}

/** Gira a matiz de uma cor RGB [0..1] por `voltas` (1 = o círculo inteiro), mantendo S e L. */
function girarMatiz(cor: readonly [number, number, number], voltas: number): [number, number, number] {
  const [r, g, b] = cor;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return [r, g, b];
  const s = d / (1 - Math.abs(2 * l - 1));
  let h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h = (((h / 6 + voltas) % 1) + 1) % 1;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h * 6) % 2) - 1));
  const m = l - c / 2;
  const [r1, g1, b1] = h < 1 / 6 ? [c, x, 0] : h < 2 / 6 ? [x, c, 0] : h < 3 / 6 ? [0, c, x] : h < 4 / 6 ? [0, x, c] : h < 5 / 6 ? [x, 0, c] : [c, 0, x];
  return [r1 + m, g1 + m, b1 + m];
}

const paraCss = ([r, g, b]: readonly [number, number, number]): string =>
  `rgb(${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)})`;

interface Cores {
  readonly destaque: string;
  readonly vizinho: string;
  readonly fundo: string;
}

/**
 * As cores do tema, do CSS. `null` até montar: antes disso não há `getComputedStyle`, e um
 * fallback escrito aqui seria a segunda fonte da cor — então o filme só nasce com a cor certa.
 */
function lerCores(dono: HTMLElement): Cores | null {
  const css = getComputedStyle(dono);
  const destaque = corDoCss(css.getPropertyValue("--cor-destaque"));
  const fundo = corDoCss(css.getPropertyValue("--fundo-do-filme"));
  if (destaque === null || fundo === null) return null;
  // 0.22 de volta: o vizinho frio do destaque — no lima, verde-água. Mesmo giro da versão
  // anterior, que o ADM já tinha aprovado no tema.
  return { destaque: paraCss(destaque), vizinho: paraCss(girarMatiz(destaque, 0.22)), fundo: paraCss(fundo) };
}

export function FilmeOriginkit() {
  const caixa = useRef<HTMLDivElement>(null);
  const [cores, setCores] = useState<Cores | null>(null);
  const [parado, setParado] = useState(false);

  useEffect(() => {
    const dono = caixa.current;
    if (dono === null) return;
    const atualizar = (): void => setCores(lerCores(dono));
    atualizar();
    const observador = new MutationObserver(atualizar);
    observador.observe(document.documentElement, { attributes: true, attributeFilter: ["data-tema", "data-modo"] });

    // A preferência pode mudar com a página aberta (macOS → Acessibilidade); ouvir a mudança
    // custa uma linha e evita "só vale depois de recarregar".
    const movimento = window.matchMedia("(prefers-reduced-motion: reduce)");
    const aplicarMovimento = (): void => setParado(movimento.matches);
    aplicarMovimento();
    movimento.addEventListener("change", aplicarMovimento);

    return () => {
      observador.disconnect();
      movimento.removeEventListener("change", aplicarMovimento);
    };
  }, []);

  // Decoração: nada aqui é conteúdo, e o leitor de tela não precisa saber que existe.
  return (
    <div ref={caixa} className="pointer-events-none absolute inset-0" aria-hidden="true">
      {cores !== null && (
        <PrismFilm
          background={cores.fundo}
          color1={cores.destaque}
          color2={cores.vizinho}
          {...(parado ? { speed: 0, hover: 0 } : {})}
          style={{ position: "absolute", inset: 0, minWidth: 0, minHeight: 0 }}
        />
      )}
    </div>
  );
}
