import type { Origem } from "./origem";

/**
 * Ideia 11 — o parágrafo do hero pela origem do visitante (ADR-039). A entrada é só a
 * caixa (`origem.ts`): seis chaves de cache por versão, então o modelo roda no máximo seis
 * vezes por mês para o site inteiro.
 *
 * 🔴 O título do hero não muda (LCP e mensagem central). Só o parágrafo de apoio, e só para
 *    quem já aceitou o termo; os outros veem a linha escrita à mão da mesma origem.
 *
 * ⚠️ `MAX_LINHA` acompanha a maior linha de `LINHAS`: o componente empilha as linhas no
 *    mesmo lugar para reservar a altura e o hero não pular (CLS).
 */
export const MAX_LINHA = 230;

export const LINHAS: Readonly<Record<Origem, string>> = {
  direto:
    "Caáju doesn't develop software. We're the design partner between people, business and technology: we make sure what your team builds is simple to use, and we prove it with research and real usage data.",
  linkedin:
    "Came from LinkedIn? Then you've seen the posts. Here's the short version: we don't build your product, we make it simple for the people who use it, and we measure that it worked.",
  busca:
    "Looking for a design partner, not another agency? We sit between people, business and technology, make what your team builds simple to use, and prove it with research and real data.",
  ia:
    "If an assistant sent you here, it got it right: Caáju is a design partner, not a software house. We make products simple to use and measure it with research and real usage data.",
  campanha:
    "You clicked for a reason. Caáju makes products simple to use, between people, business and technology, and we prove it with research and real usage data, not opinions.",
  indicacao:
    "Someone thought of us for you. Caáju doesn't develop software: we make sure what your team builds is simple to use, and we prove it with research and real usage data.",
};
