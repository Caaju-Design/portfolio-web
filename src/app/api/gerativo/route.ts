import { NextResponse, type NextRequest } from "next/server";

import { esquemaDeResposta, type Resposta } from "@/lib/gerativo/catalogo";
import {
  ativo,
  chaveDeCache,
  consumirChamada,
  consumirPedido,
  gravarCache,
  lerCache,
  visitanteDe,
} from "@/lib/gerativo/guardas";
import { gerar } from "@/lib/gerativo/openrouter";
import { RECURSOS } from "@/lib/gerativo/recursos";
import { TERMO_VERSAO } from "@/lib/gerativo/termo";

export const runtime = "nodejs";

/**
 * POST /api/gerativo — a única porta da experiência gerativa (ADR-036).
 *
 * Corpo: `{ recurso, termo, entrada }`. Resposta: `{ origem, blocos }`, onde `origem` diz
 * de onde veio — `modelo`, `cache` ou `estatico` — e `blocos` segue o catálogo do caaju-ui.
 *
 * 🔴 Sem o termo vigente aceito, 428 e nada acontece. O cliente mostra o termo antes; isto
 *    é a garantia do lado de cá, para quem chamar a rota direto.
 *
 * 🔴 Esta rota NÃO importa `@/lib/firebase/admin`. O banco dela é outro projeto
 *    (`lib/gerativo/firebase.ts`); o `check-adr.mjs` barra a mistura.
 *
 * Toda falha que não é do visitante vira resposta ESTÁTICA com 200: o bloco aparece, com
 * texto nosso, e a página não quebra. O motivo vai no campo `aviso`, em linguagem de gente.
 */
const MAIOR_CORPO = 4 * 1024;

const AVISOS = {
  desligado: "Our generator is resting right now, so here's the version we wrote by hand.",
  pedidos: "You've explored a lot today. Here's the hand-written version; come back tomorrow for more.",
  chamadas: "You've used today's fresh generations. Here's the hand-written version.",
  teto: "The generator hit today's limit. Here's the hand-written version.",
  falha: "The generator stumbled, so here's the version we wrote by hand.",
} as const;

const estatico = (blocos: Resposta, aviso: keyof typeof AVISOS) =>
  NextResponse.json({ origem: "estatico", aviso: AVISOS[aviso], ...blocos });

export async function POST(request: NextRequest) {
  if (Number(request.headers.get("content-length") ?? "0") > MAIOR_CORPO) {
    return NextResponse.json({ erro: "grande demais" }, { status: 413 });
  }

  let corpo: { recurso?: unknown; termo?: unknown; entrada?: unknown };
  try {
    const texto = await request.text();
    if (texto.length > MAIOR_CORPO) return NextResponse.json({ erro: "grande demais" }, { status: 413 });
    corpo = JSON.parse(texto);
  } catch {
    return NextResponse.json({ erro: "corpo inválido" }, { status: 400 });
  }

  const recurso = typeof corpo.recurso === "string" ? RECURSOS[corpo.recurso] : undefined;
  if (!recurso) return NextResponse.json({ erro: "recurso desconhecido" }, { status: 404 });
  if (corpo.termo !== TERMO_VERSAO) return NextResponse.json({ erro: "termo" }, { status: 428 });

  const entrada = recurso.ler(corpo.entrada);
  if (entrada === null) return NextResponse.json({ erro: "entrada inválida" }, { status: 422 });

  if (!ativo()) return estatico(recurso.estatico(entrada), "desligado");

  try {
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "";
    const visitante = await visitanteDe(ip, request.headers.get("user-agent") ?? "");

    const negadoPedido = await consumirPedido(visitante);
    if (negadoPedido) return estatico(recurso.estatico(entrada), negadoPedido);

    const chave = chaveDeCache(recurso.id, recurso.versao, entrada);
    const emCache = await lerCache(chave);
    if (emCache) return NextResponse.json({ origem: "cache", ...emCache });

    const negadoChamada = await consumirChamada(visitante);
    if (negadoChamada) return estatico(recurso.estatico(entrada), negadoChamada);

    const { sistema, usuario } = recurso.prompt(entrada);
    const { resposta, modelo } = await gerar(
      { sistema, usuario, esquema: esquemaDeResposta(recurso.tipos, recurso.maxBlocos), nome: recurso.id },
      async () => (await consumirChamada(visitante)) === null,
    );
    await gravarCache(chave, recurso.id, resposta, modelo);
    return NextResponse.json({ origem: "modelo", ...resposta });
  } catch (erro) {
    // Só o nome: a mensagem pode trazer pedaço do prompt ou da resposta do provedor.
    console.error("[gerativo] falhou", (erro as Error)?.name ?? "desconhecido");
    return estatico(recurso.estatico(entrada), "falha");
  }
}
