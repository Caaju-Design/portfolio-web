import { createHmac, timingSafeEqual } from "node:crypto";
import { revalidatePath } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";

export const runtime = "nodejs";

/**
 * POST /api/revalidar — o Sales do OS publicou ou mudou um case (ADR-033 do site ·
 * ADR-0087 do OS, decisão 7). Atualiza o `/work` e a página do case sem esperar a hora do ISR.
 *
 * Mesmo desenho do push para o n8n (`lib/audit.ts`), no sentido contrário: o corpo vem
 * assinado com HMAC-SHA256 em `X-Caaju-Assinatura: sha256=<hex>`.
 *
 * 🔴 Falha fechada: sem `REVALIDAR_SEGREDO`, a rota recusa tudo (P595 do OS).
 *
 * Reenviar uma requisição assinada só refaz a revalidação, que o próprio ISR já faz sozinho
 * a cada hora; por isso não há janela de tempo nem nonce. Se esta rota um dia passar a
 * MUDAR dado, isso deixa de valer.
 */
const SLUG = /^[a-z0-9-]{1,80}$/;

function assinaturaConfere(corpo: string, cabecalho: string | null, segredo: string): boolean {
  if (!cabecalho?.startsWith("sha256=")) return false;
  const recebida = Buffer.from(cabecalho.slice("sha256=".length), "hex");
  const esperada = createHmac("sha256", segredo).update(corpo).digest();
  return recebida.length === esperada.length && timingSafeEqual(recebida, esperada);
}

export async function POST(request: NextRequest) {
  const segredo = process.env.REVALIDAR_SEGREDO;
  if (!segredo) return NextResponse.json({ ok: false }, { status: 503 });

  const corpo = await request.text();
  if (!assinaturaConfere(corpo, request.headers.get("x-caaju-assinatura"), segredo)) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }

  let slug: unknown;
  try {
    slug = (JSON.parse(corpo) as { slug?: unknown }).slug;
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  revalidatePath("/work");
  if (typeof slug === "string" && SLUG.test(slug)) revalidatePath(`/work/${slug}`);
  return NextResponse.json({ ok: true });
}
