import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";

import { ipDoCliente } from "@/lib/ip";

import { FieldValue } from "firebase-admin/firestore";

import { SESSION_COOKIE, SESSION_MAX_AGE_MS, adminAuth, adminDb } from "@/lib/firebase/admin";
import { logAccess } from "@/lib/audit";
import { pedirAcesso } from "@/lib/acesso/pedidos";
import { politicaDoCase } from "@/lib/acesso/politica";

export const runtime = "nodejs";

/**
 * POST /api/access/session
 * Troca o ID token (obtido no client após o magic link) por um session
 * cookie HttpOnly, e concede a claim de acesso ao case solicitado.
 */
export async function POST(request: NextRequest) {
  const ip = ipDoCliente(request.headers) || "unknown";
  const userAgent = request.headers.get("user-agent") ?? "unknown";

  let idToken: string | undefined;
  let caseSlug: string | undefined;
  try {
    ({ idToken, caseSlug } = await request.json());
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  if (!idToken || !caseSlug) return NextResponse.json({ ok: false }, { status: 400 });
  // ADR-042: só slug no formato dos cases entra no `caseAccess` (sem lixo arbitrário no banco).
  if (typeof idToken !== "string" || typeof caseSlug !== "string" || !/^[a-z0-9-]{1,80}$/.test(caseSlug)) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  try {
    const auth = adminAuth();
    const decoded = await auth.verifyIdToken(idToken, true);

    // Token recém-emitido: o login precisa ter ocorrido nos últimos 5 minutos.
    const ageMs = Date.now() - decoded.auth_time * 1000;
    if (ageMs > 5 * 60 * 1000) {
      return NextResponse.json({ ok: false, message: "Link expired." }, { status: 401 });
    }

    // ADR-043: o que a sessão concede depende do modo que o Sales definiu para o case.
    //   magic-link → concede aqui (como sempre foi), presa à época da política
    //   aprovacao  → NÃO concede: abre o pedido e avisa o Sales; quem libera é a Manu
    //   livre/senha/sem-material → nada a conceder; a sessão serve só de identidade
    const politica = await politicaDoCase(caseSlug);
    let resultado: "concedido" | "aguardando" | "sem-concessao" = "sem-concessao";

    if (politica?.modo === "magic-link") {
      // A concessao vive no Firestore, NAO em custom claim do token.
      //
      // Custom claim so entra no token no momento da emissao. O codigo anterior
      // chamava setCustomUserClaims e logo depois createSessionCookie(idToken)
      // com o MESMO token de antes — o cookie nascia sem a claim, e a pagina
      // protegida devolvia 404 para todo mundo, sempre. O gate nunca abriu.
      //
      // Guardar no banco tambem resolve revogacao: apagar o slug (ou subir a
      // epoca no Sales) derruba o acesso na requisicao seguinte.
      //
      // arrayUnion em vez de ler-modificar-gravar: dois pedidos simultaneos nao
      // se sobrescrevem.
      await adminDb()
        .collection("clientUsers")
        .doc(decoded.uid)
        .set(
          {
            email: decoded.email ?? null,
            caseAccess: FieldValue.arrayUnion(caseSlug),
            acessos: { [caseSlug]: { via: "magic-link", epoca: politica.epoca, em: new Date() } },
            lastGrantedAt: new Date(),
          },
          { merge: true },
        );
      resultado = "concedido";
    } else if (politica?.modo === "aprovacao" && decoded.email) {
      const status = await pedirAcesso({ uid: decoded.uid, email: decoded.email, caseSlug, epoca: politica.epoca });
      resultado = status === "aprovado" ? "concedido" : "aguardando";
    }

    const sessionCookie = await auth.createSessionCookie(idToken, {
      expiresIn: SESSION_MAX_AGE_MS,
    });

    (await cookies()).set(SESSION_COOKIE, sessionCookie, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
      maxAge: SESSION_MAX_AGE_MS / 1000,
    });

    await logAccess({
      action: resultado === "concedido" ? "granted" : "requested",
      reason: `${politica?.modo ?? "sem-case"}:${resultado}`,
      email: decoded.email ?? "unknown",
      uid: decoded.uid,
      caseSlug,
      ip,
      userAgent,
    });

    return NextResponse.json({ ok: true, resultado });
  } catch (error) {
    console.error("[access/session] verificação falhou", (error as { code?: string })?.code ?? (error as Error)?.name ?? "desconhecido");
    return NextResponse.json({ ok: false }, { status: 401 });
  }
}
