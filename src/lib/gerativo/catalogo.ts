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

/** As seis etapas do método (plataforma estratégica v1.0, `content/disciplines.ts`). */
export const ETAPAS = ["Investigate", "Discover", "Structure", "Design", "Enable", "Evolve"] as const;

/**
 * Ideia 13 — o roadmap das seis etapas lido para o caso do visitante. `atual` é onde ele
 * está hoje; cada item diz o que aquela etapa significaria para ele.
 */
const blocoEtapas = z.strictObject({
  tipo: z.literal("etapas"),
  atual: z.enum(ETAPAS),
  itens: z.array(z.strictObject({ etapa: z.enum(ETAPAS), texto: texto(200) })).min(3).max(6),
});

/**
 * Ideia 10 — simulador de Design System. A paleta é DADO do visitante, não cor do site:
 * por isso aqui hex é permitido, e só no formato `#rrggbb` (a regex fecha a porta para
 * qualquer outra coisa entrar num `style`). Fonte é uma lista fechada de famílias que o
 * navegador já tem — nada de baixar fonte de terceiro (CSP, peso, privacidade).
 */
export const PAPEIS_DE_COR = ["fundo", "texto", "primaria", "secundaria", "destaque", "apoio"] as const;
export const FAMILIAS = ["geometrica", "humanista", "grotesca", "serifada", "slab", "mono"] as const;

const blocoPaleta = z.strictObject({
  tipo: z.literal("paleta"),
  nome: texto(40),
  cores: z
    .array(
      z.strictObject({
        papel: z.enum(PAPEIS_DE_COR),
        nome: texto(24),
        hex: z.string().regex(/^#[0-9a-fA-F]{6}$/),
      }),
    )
    .min(4)
    .max(6),
  fonteTitulo: z.enum(FAMILIAS),
  fonteTexto: z.enum(FAMILIAS),
  porque: texto(300),
});

/**
 * Ideia 6 — Golden Circle (Simon Sinek) da ideia do visitante. Ele traz o porquê; a Caáju
 * desenha o como; o time dele constrói o quê. O cliente troca de anel sem nova chamada.
 */
const blocoCirculo = z.strictObject({
  tipo: z.literal("circulo"),
  porque: texto(220),
  como: texto(320),
  oque: texto(220),
});

/**
 * Ideia 15 — wireframe de site simples (institucional ou landing). Baixa fidelidade de
 * propósito: caixas, rótulo da seção, título e uma linha. Nada de cor, nada de imagem.
 */
export const SECOES = [
  "hero",
  "prova",
  "beneficios",
  "como-funciona",
  "servicos",
  "sobre",
  "depoimentos",
  "faq",
  "cta",
  "contato",
] as const;

const blocoWireframe = z.strictObject({
  tipo: z.literal("wireframe"),
  pagina: texto(60),
  secoes: z
    .array(z.strictObject({ secao: z.enum(SECOES), titulo: texto(70), texto: texto(160) }))
    .min(4)
    .max(8),
});

export const BLOCOS = {
  titulo: blocoTitulo,
  texto: blocoTexto,
  cartao: blocoCartao,
  comparativo: blocoComparativo,
  indicadores: blocoIndicadores,
  aviso: blocoAviso,
  acao: blocoAcao,
  etapas: blocoEtapas,
  paleta: blocoPaleta,
  circulo: blocoCirculo,
  wireframe: blocoWireframe,
} as const;

export type TipoDeBloco = keyof typeof BLOCOS;

export type Bloco =
  | z.infer<typeof blocoTitulo>
  | z.infer<typeof blocoTexto>
  | z.infer<typeof blocoCartao>
  | z.infer<typeof blocoComparativo>
  | z.infer<typeof blocoIndicadores>
  | z.infer<typeof blocoAviso>
  | z.infer<typeof blocoAcao>
  | z.infer<typeof blocoEtapas>
  | z.infer<typeof blocoPaleta>
  | z.infer<typeof blocoCirculo>
  | z.infer<typeof blocoWireframe>;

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
