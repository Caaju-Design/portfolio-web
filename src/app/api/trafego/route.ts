import { NextResponse, type NextRequest } from "next/server";

import { ipDoCliente } from "@/lib/ip";

import { site } from "@/lib/site";
import { registrarPaginaVista } from "@/lib/trafego/registrar";

export const runtime = "nodejs";

/**
 * POST /api/trafego — o beacon do `Contador` (ADR-033 do site · ADR-0087 do OS).
 *
 * Responde 204 sempre, inclusive quando não conta: contagem nunca derruba página, e
 * resposta diferente por motivo ensinaria a quem testa o que passa.
 *
 * O corpo vem como texto porque `navigator.sendBeacon` com string manda `text/plain`, que
 * não dispara preflight de CORS. O maior corpo válido tem algumas centenas de bytes (o
 * host de quem indicou tem no máximo 253 pela RFC 1035, e o caminho só conta se for rota
 * conhecida); 4 KiB é folga de mais de cinco vezes, e o resto é recusado sem ler.
 *
 * Rate limit: o teto é estrutural, em `registrar.ts` (uma soma por visitante, rota e dia).
 */
const MAIOR_CORPO = 4 * 1024;

const NADA = () => new NextResponse(null, { status: 204 });

export async function POST(request: NextRequest) {
  const tamanho = Number(request.headers.get("content-length") ?? "0");
  if (tamanho > MAIOR_CORPO) return NADA();

  let corpo: { p?: unknown; r?: unknown; u?: unknown; w?: unknown };
  try {
    const texto = await request.text();
    if (texto.length > MAIOR_CORPO) return NADA();
    corpo = JSON.parse(texto);
  } catch {
    return NADA();
  }

  try {
    await registrarPaginaVista({
      caminho: corpo.p,
      referer: corpo.r,
      temUtm: corpo.u === true,
      webdriver: corpo.w,
      ip: ipDoCliente(request.headers),
      userAgent: request.headers.get("user-agent"),
      hostDoSite: new URL(site.url).hostname,
    });
  } catch (erro) {
    // Só o nome do erro: a mensagem do Firestore pode embutir o caminho do documento.
    console.error("[trafego] falha ao contar", (erro as Error)?.name ?? "desconhecido");
  }
  return NADA();
}
