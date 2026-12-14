import { NextResponse, type NextRequest } from "next/server";

import { lerEventoDecisao } from "@/lib/acesso/contrato";
import { lerEventoAssinado } from "@/lib/acesso/entrada-do-sales";
import { aplicarDecisao } from "@/lib/acesso/pedidos";
import { esquecerEvento } from "@/lib/acesso/politica";

export const runtime = "nodejs";

/**
 * POST /api/access/decisao — a Manu aprovou, negou ou revogou um pedido no Sales (ADR-043).
 * Só servidor a servidor, assinado. O corpo só traz o `pedidoId`: quem é a pessoa e qual é o
 * case o site lê do próprio documento, então a decisão não consegue apontar para outra coisa.
 * 404 `inexistente` = o pedido não nasceu aqui.
 */
export async function POST(request: NextRequest) {
  const r = await lerEventoAssinado(request, lerEventoDecisao);
  if ("resposta" in r) return r.resposta;
  try {
    const status = await aplicarDecisao(r.evento);
    return NextResponse.json({ status }, { status: status === "inexistente" ? 404 : 200 });
  } catch (erro) {
    await esquecerEvento(r.evento.idEvento);
    console.error("[access/decisao] falhou", (erro as Error)?.name ?? "desconhecido");
    return NextResponse.json({ erro: "interno" }, { status: 500 });
  }
}
