import { z } from "zod";

/**
 * O catálogo do que o modelo PODE pedir para desenhar (ADR-036).
 *
 * 🔴 O modelo nunca escreve HTML, CSS, classe ou URL. Ele devolve uma lista de blocos deste
 *    catálogo, e cada bloco tem um componente do caaju-ui do outro lado
 *    (`components/gerativo/Renderizador.tsx`). Texto vira texto: o React escapa, então
 *    `<script>` no meio de uma frase aparece como `<script>` na tela, e não roda.
 *
 * 🔴 Link não é texto livre. `acao.destino` é uma lista fechada de rotas do próprio site;
 *    o renderizador traduz. Um modelo convencido por uma entrada maliciosa a "mandar o
 *    visitante para tal endereço" não tem como escrever o endereço.
 *
 * ⚠️ Todo campo é OBRIGATÓRIO e todo objeto é estrito (campo a mais = recusa). Opcional
 *    é onde modelo pequeno inventa; "sem etiqueta" é lista vazia, "sem apoio" é texto vazio.
 *
 * ⚠️ Os limites de tamanho são de layout, não de economia: um título de 300 caracteres
 *    quebra o cartão. Mudou o desenho? Revise o limite junto.
 */

const texto = (max: number) => z.string().trim().min(1).max(max);
const textoOpcional = (max: number) => z.string().trim().max(max);

export const DESTINOS = ["agendar", "strategy", "design", "evolution", "work", "how-we-work"] as const;

const blocoTitulo = z.strictObject({
  tipo: z.literal("titulo"),
  texto: texto(90),
});

const blocoTexto = z.strictObject({
  tipo: z.literal("texto"),
  texto: texto(600),
});

const blocoCartao = z.strictObject({
  tipo: z.literal("cartao"),
  titulo: texto(70),
  texto: texto(420),
  tom: z.enum(["normal", "secundario", "destaque"]),
  etiquetas: z.array(texto(28)).max(3),
});

const blocoComparativo = z.strictObject({
  tipo: z.literal("comparativo"),
  rotuloA: texto(40),
  rotuloB: texto(40),
  linhas: z
    .array(z.strictObject({ aspecto: texto(48), a: texto(180), b: texto(180) }))
    .min(2)
    .max(6),
});

const blocoIndicadores = z.strictObject({
  tipo: z.literal("indicadores"),
  itens: z
    .array(z.strictObject({ rotulo: texto(48), valor: texto(18), apoio: textoOpcional(90) }))
    .min(1)
    .max(3),
});

const blocoAviso = z.strictObject({
  tipo: z.literal("aviso"),
  texto: texto(260),
});

const blocoAcao = z.strictObject({
  tipo: z.literal("acao"),
  destino: z.enum(DESTINOS),
  rotulo: texto(40),
});

export const BLOCOS = {
  titulo: blocoTitulo,
  texto: blocoTexto,
  cartao: blocoCartao,
  comparativo: blocoComparativo,
  indicadores: blocoIndicadores,
  aviso: blocoAviso,
  acao: blocoAcao,
} as const;

export type TipoDeBloco = keyof typeof BLOCOS;

export type Bloco =
  | z.infer<typeof blocoTitulo>
  | z.infer<typeof blocoTexto>
  | z.infer<typeof blocoCartao>
  | z.infer<typeof blocoComparativo>
  | z.infer<typeof blocoIndicadores>
  | z.infer<typeof blocoAviso>
  | z.infer<typeof blocoAcao>;

export type Destino = (typeof DESTINOS)[number];

/** O que o modelo devolve e o que a rota entrega ao cliente. */
export type Resposta = { blocos: Bloco[] };

/**
 * O esquema de resposta de um recurso: só os tipos de bloco que ele permite.
 * Cada recurso fecha o próprio catálogo — o comparador não precisa de aviso solto, e um
 * catálogo menor é prompt menor e menos jeito de errar.
 */
export function esquemaDeResposta(tipos: readonly TipoDeBloco[], max = 8) {
  const opcoes = tipos.map((t) => BLOCOS[t]);
  const bloco =
    opcoes.length === 1
      ? opcoes[0]
      : z.discriminatedUnion("tipo", opcoes as unknown as [typeof blocoTitulo, typeof blocoTexto]);
  return z.strictObject({ blocos: z.array(bloco).min(1).max(max) });
}
