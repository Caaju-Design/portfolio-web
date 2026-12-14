import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";

import { abrirPasses, comPasse, SLUG, selarPasses, senhaConfere, VALIDADE_PASSE_S } from "@/lib/acesso/contrato";
import { COOKIE_PASSE, chaveDoPasse, politicaDoCase } from "@/lib/acesso/politica";
import { logAccess, upsertLead } from "@/lib/audit";
import { ipDoCliente } from "@/lib/ip";
import { checkRateLimit, classifyEmail } from "@/lib/rate-limit";

export const runtime = "nodejs";

/**
 * POST /api/access/senha — case em modo `senha` (ADR-043).
 *
 * A senha é conferida contra o hash scrypt que o Sales mandou; o site nunca guardou a senha
 * em claro. Acertou: cookie de passe HttpOnly, assinado pelo site, preso ao case e à época da
 * política. O e-mail é obrigatório (lead + marca d'água + log de NDA), mas NÃO é verificado:
 * quem precisa de identidade provada usa `magic-link` ou `aprovacao`.
 *
 * Resposta igual para "case não existe", "case não é de senha" e "senha errada": 401.
 * Força bruta: 5 tentativas por IP+case a cada 15 min e 50 por case por hora.
 */
const ERRADO = { ok: false, message: "That password didn't work." };

export async function POST(request: NextRequest) {
  const ip = ipDoCliente(request.headers) || "unknown";
  const userAgent = request.headers.get("user-agent") ?? "unknown";

  let body: { caseSlug?: unknown; senha?: unknown; email?: unknown; website?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  if (body.website) return NextResponse.json(ERRADO, { status: 401 }); // honeypot

  const caseSlug = typeof body.caseSlug === "string" ? body.caseSlug.trim() : "";
  const senha = typeof body.senha === "string" ? body.senha : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase().slice(0, 254) : "";
  if (!SLUG.test(caseSlug) || !senha || senha.length > 200 || !email) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  const veredito = classifyEmail(email);
  if (veredito === "invalid" || veredito === "disposable") {
    return NextResponse.json({ ok: false, message: "Please use a valid work email." }, { status: 400 });
  }

  const porIp = await checkRateLimit(`senha:${ip}:${caseSlug}`, 5, 15 * 60 * 1000);
  const porCase = await checkRateLimit(`senha:${caseSlug}`, 50, 60 * 60 * 1000);
  if (!porIp.allowed || !porCase.allowed) {
    await logAccess({ action: "denied", email, caseSlug, ip, userAgent, reason: "senha-rate-limited" });
    return NextResponse.json({ ok: false, message: "Too many attempts. Try again later." }, { status: 429 });
  }

  const chave = chaveDoPasse();
  const politica = await politicaDoCase(caseSlug);
  if (!chave || politica?.modo !== "senha" || !(await senhaConfere(senha, politica.senhaHash))) {
    await logAccess({ action: "denied", email, caseSlug, ip, userAgent, reason: "senha" });
    return NextResponse.json(ERRADO, { status: 401 });
  }

  const loja = await cookies();
  const passes = comPasse(abrirPasses(loja.get(COOKIE_PASSE)?.value, chave), {
    s: caseSlug,
    e: politica.epoca,
    x: Math.floor(Date.now() / 1000) + VALIDADE_PASSE_S,
    m: email,
  });
  loja.set(COOKIE_PASSE, selarPasses(passes, chave), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: VALIDADE_PASSE_S,
  });

  await upsertLead({ email, caseSlug, ip, userAgent }).catch(() => {});
  await logAccess({ action: "granted", email, caseSlug, ip, userAgent, reason: "senha" });
  return NextResponse.json({ ok: true });
}
