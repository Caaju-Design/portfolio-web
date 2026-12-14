import { NextResponse, type NextRequest } from "next/server";

import { lerEventoPolitica } from "@/lib/acesso/contrato";
import { lerEventoAssinado } from "@/lib/acesso/entrada-do-sales";
import { esquecerEvento, salvarPolitica } from "@/lib/acesso/politica";

export const runtime = "nodejs";

/**
 * POST /api/access/politica — o Sales do OS define o modo de acesso de um case (ADR-043).
 * Só servidor a servidor, assinado. Ver `docs/contrato-acesso-sales.md`.
 */
export async function POST(request: NextRequest) {
  const r = await lerEventoAssinado(request, lerEventoPolitica);
  if ("resposta" in r) return r.resposta;
  try {
    const status = await salvarPolitica(r.evento);
    return NextResponse.json({ status });
  } catch (erro) {
    await esquecerEvento(r.evento.idEvento);
    console.error("[access/politica] falhou", (erro as Error)?.name ?? "desconhecido");
    return NextResponse.json({ erro: "interno" }, { status: 500 });
  }
}
