"use client";

import type { CSSProperties } from "react";

import { FilmeDePrisma } from "../FilmeDePrisma";

/**
 * O que `@originkit/prism-film` vira no ESPELHO PÚBLICO. (ADR-032)
 *
 * O Prism Film da Originkit é código licenciado e mora em `src/vendor/originkit/`, que o
 * `vitrine.yml` apaga de todo o histórico antes de publicar. Sem esta reserva o espelho não
 * compilaria — e a Vercel builda dele. Aqui entra o `FilmeDePrisma` próprio da Caáju, e as
 * props da Originkit são aceitas e ignoradas: as cores ele já lê sozinho do tema.
 *
 * ⚠️ A assinatura espelha a `PrismFilmProps` de lá. Se ela mudar, o `tsc` do repositório
 *    privado não acusa (ele resolve para a Originkit); quem acusa é o build do espelho.
 */
export default function PrismFilmReserva(_props: {
  style?: CSSProperties;
  background?: string;
  color1?: string;
  color2?: string;
  speed?: number;
  size?: number;
  angle?: number;
  split?: number;
  hover?: number;
  reach?: number;
  width?: number;
  height?: number;
}) {
  return <FilmeDePrisma />;
}
