import { NextResponse, type NextRequest } from "next/server";

import { ipDoCliente } from "@/lib/ip";

import { createBooking, getAvailableSlots } from "@/lib/booking";
import { logAccess, upsertLead } from "@/lib/audit";
import { checkRateLimit, classifyEmail } from "@/lib/rate-limit";
import { leadDoSelo, registrarEvento } from "@/lib/leads/sales-os";
import { blocoDeVisitante, fusoDeVisitante, linhaDeVisitante } from "@/lib/texto-de-visitante";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const ip = ipDoCliente(request.headers) || "unknown";
  const userAgent = request.headers.get("user-agent") ?? "unknown";

  // ADR-042: tudo `unknown` até passar pela limpeza; nada do corpo segue cru.
  let body: {
    start?: unknown; name?: unknown; email?: unknown;
    company?: unknown; notes?: unknown; timeZone?: unknown; website?: unknown;
    /** Selo do card da proposta-relâmpago (ADR-042), só quando a pessoa marcou "anexar". */
    lead?: unknown;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, message: "Invalid request." }, { status: 400 });
  }

  if (body.website) return NextResponse.json({ ok: true }); // honeypot

  // ADR-042: nome e empresa numa linha, sem link e sem caractere invisível; notas com tamanho.
  // Vão para o convite do Google Agenda (escapados lá), para o Firestore e para o card.
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase().slice(0, 254) : "";
  const name = linhaDeVisitante(body.name, 120);
  const company = linhaDeVisitante(body.company, 120);
  const notes = blocoDeVisitante(body.notes, 1500);
  const timeZone = fusoDeVisitante(body.timeZone);
  const start = typeof body.start === "string" ? body.start.slice(0, 40) : "";

  if (!email || !name || !start) {
    return NextResponse.json({ ok: false, message: "Missing fields." }, { status: 400 });
  }

  const verdict = classifyEmail(email);
  if (verdict === "invalid" || verdict === "disposable") {
    return NextResponse.json({ ok: false, message: "Please use a valid work email." }, { status: 400 });
  }

  const byIp = await checkRateLimit(`book:ip:${ip}`, 5, 3600_000);
  const byEmail = await checkRateLimit(`book:email:${email}`, 2, 86_400_000);
  if (!byIp.allowed || !byEmail.allowed) {
    return NextResponse.json(
      { ok: false, message: "Too many attempts. Try again later." },
      { status: 429 },
    );
  }

  // Revalida no servidor: o horário precisa estar realmente livre AGORA.
  // Sem isto, duas pessoas na mesma tela reservam o mesmo slot.
  const available = await getAvailableSlots();
  if (!available.some((s) => s.start === start)) {
    return NextResponse.json(
      { ok: false, message: "That slot was just taken. Pick another one." },
      { status: 409 },
    );
  }

  try {
    const result = await createBooking({
      startIso: start,
      name,
      email,
      company: company || undefined,
      notes: notes || undefined,
      visitorTimeZone: timeZone || undefined,
    });

    await upsertLead({
      email, company: company || undefined, caseSlug: "booking", ip, userAgent,
    });
    await logAccess({
      action: "granted", email, caseSlug: "booking", ip, userAgent, reason: "call-booked",
    });

    // ADR-037: a pessoa marcou "anexar o escopo". O card anônimo no Sales do OS ganha o
    // contato e vai para "Conversa agendada". Falhou? A reunião já está marcada e o lead
    // continua na Firestore de operação via upsertLead — o card só fica anônimo.
    // ADR-042: só o selo que este servidor deu à aba abre o card; id solto não anexa contato.
    const lead = leadDoSelo(body.lead);
    if (lead) {
      await registrarEvento(lead, {
        tipo: "agendou",
        em: new Date().toISOString(),
        contato: { nome: name, email, empresa: company },
        reuniao: start,
      });
    }

    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    // ADR-042: só o resumo; o objeto de erro pode carregar o evento com nome e e-mail.
    console.error("[booking/create]", (error as Error)?.message ?? "desconhecido");
    return NextResponse.json(
      { ok: false, message: "Couldn't complete the booking. Please email me instead." },
      { status: 500 },
    );
  }
}
