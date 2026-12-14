import "server-only";

import { NextResponse, type NextRequest } from "next/server";

import { assinaturaValida } from "./contrato.ts";
import { eventoNovo, segredoDoSales } from "./politica";

/**
 * Porta de entrada do Sales do OS no site (ADR-043). Servidor a servidor, nunca navegador:
 * sem cookie, sem CORS, e só passa o que estiver assinado com `SALES_ACESSO_SEGREDO` dentro
 * de 5 minutos e com `idEvento` nunca visto.
 *
 * Respostas: 401 assinatura · 413 corpo grande · 422 contrato · 200 `repetido` (o OS pode
 * reenviar o mesmo evento sem medo: idempotente).
 */
export async function lerEventoAssinado<T>(
  request: NextRequest,
  ler: (dados: unknown) => (T & { idEvento: string }) | null,
): Promise<{ evento: T & { idEvento: string } } | { resposta: NextResponse }> {
  const segredo = segredoDoSales();
  if (!segredo) return { resposta: NextResponse.json({ erro: "nao_configurado" }, { status: 503 }) };

  const corpo = await request.text();
  if (corpo.length > 4096) return { resposta: NextResponse.json({ erro: "grande_demais" }, { status: 413 }) };

  const ok = assinaturaValida(
    corpo,
    request.headers.get("x-caaju-carimbo"),
    request.headers.get("x-caaju-assinatura"),
    segredo,
  );
  if (!ok) return { resposta: NextResponse.json({ erro: "assinatura" }, { status: 401 }) };

  let dados: unknown;
  try {
    dados = JSON.parse(corpo);
  } catch {
    return { resposta: NextResponse.json({ erro: "contrato" }, { status: 422 }) };
  }
  const evento = ler(dados);
  if (!evento) return { resposta: NextResponse.json({ erro: "contrato" }, { status: 422 }) };

  if (!(await eventoNovo(evento.idEvento))) {
    return { resposta: NextResponse.json({ status: "repetido" }) };
  }
  return { evento };
}
