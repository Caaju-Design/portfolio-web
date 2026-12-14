import { after, NextResponse, type NextRequest } from "next/server";

import { ipDoCliente } from "@/lib/ip";

import { esquemaDeResposta, type Resposta } from "@/lib/gerativo/catalogo";
import {
  ativo,
  chaveDeCache,
  consumirChamada,
  consumirLead,
  consumirPedido,
  gravarCache,
  identidadesDe,
  lerCache,
} from "@/lib/gerativo/guardas";
import { limparSaida } from "@/lib/gerativo/saida";
import { gerar } from "@/lib/gerativo/openrouter";
import { PaginaInacessivel } from "@/lib/gerativo/buscar-pagina";
import { criarLeadComFila, drenarFila, registrarAuditoriaComFila } from "@/lib/leads/fila";
import { leadDoSelo, novoIdExterno, seloDoLead } from "@/lib/leads/sales-os";
import { RECURSOS } from "@/lib/gerativo/recursos";
import { pareceRobo } from "@/lib/gerativo/robo";
import { TERMO_VERSAO } from "@/lib/gerativo/termo";

export const runtime = "nodejs";

/**
 * POST /api/gerativo — a única porta da experiência gerativa (ADR-036).
 *
 * Corpo: `{ recurso, termo, entrada }`. Resposta: `{ origem, blocos, aviso?, lead? }`, onde
 * `origem` diz de onde veio — `modelo`, `cache` ou `estatico` —, `blocos` segue o catálogo
 * do caaju-ui e `lead` é o SELO do card criado no Sales do OS (ADR-042: `idExterno.hora.selo`,
 * nunca o id puro; o navegador só guarda e devolve).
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
  credito: "The quick audit only runs when we have AI credit to spare. Here's what we'd look at on a call.",
  pagina: "We couldn't open that page from here (it has to be a public https address). Here's what we'd look at on a call.",
  robo: "Automated clients get the hand-written version. Structured data for agents lives at /agents.json.",
} as const;

/**
 * ADR-041: só o próprio site chama esta rota pelo navegador. Navegador moderno manda
 * `Sec-Fetch-Site`; outro site embutindo um `fetch`/formulário para cá gastaria a cota do
 * visitante dele (e criaria card no Sales em nome dele). Cliente sem navegador não manda o
 * cabeçalho e cai nas cotas normais.
 */
function deOutroSite(request: NextRequest): boolean {
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") return true;
  const origem = request.headers.get("origin");
  if (!origem) return false;
  try {
    return new URL(origem).host !== request.nextUrl.host;
  } catch {
    return true;
  }
}

const ipDe = (request: NextRequest) => ipDoCliente(request.headers);

export async function POST(request: NextRequest) {
  if (deOutroSite(request)) return NextResponse.json({ erro: "origem" }, { status: 403 });
  if (Number(request.headers.get("content-length") ?? "0") > MAIOR_CORPO) {
    return NextResponse.json({ erro: "grande demais" }, { status: 413 });
  }

  let corpo: { recurso?: unknown; termo?: unknown; entrada?: unknown; lead?: unknown };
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

  const { resposta, origem, aviso } = await responder(request, recurso, entrada);

  // ADR-037: o recurso que vira card no Sales do OS cria o lead AGORA, antes do clique em
  // "agendar conversa". Esperamos a resposta (5s no máximo) porque a função da Vercel pode
  // ser congelada logo depois do return; falhou, o visitante não percebe.
  let lead: string | undefined;
  if (recurso.briefing && aviso !== AVISOS.pedidos && aviso !== AVISOS.robo) {
    // ADR-040: a auditoria entra no card que a proposta já criou nesta aba, se houver.
    // ADR-042: só vale o selo que este servidor deu a esta aba (48 h), nunca um id solto.
    const existente = recurso.enriquecer ? (leadDoSelo(corpo.lead) ?? undefined) : undefined;
    if (existente) {
      lead = existente;
    } else if (await consumirLead(ipDe(request))) {
      const idExterno = novoIdExterno();
      const pagina = paginaDe(request.headers.get("referer"));
      const criado = await criarLeadComFila({
        idExterno,
        origem: `site:${recurso.id}`,
        criadoEm: new Date().toISOString(),
        briefing: recurso.briefing(entrada),
        escopo: resposta,
        trafego: { pagina },
      });
      if (criado) lead = idExterno;
    }
    // Só auditoria de verdade vai para o card; o texto escrito à mão não diz nada da página.
    if (lead && recurso.enriquecer && origem !== "estatico") {
      const { url } = entrada as { url: string };
      await registrarAuditoriaComFila(lead, { tipo: "auditoria", em: new Date().toISOString(), url, resultado: resposta });
    }
  }

  // Pendência 47: o que ficou na fila (OS fora do ar) sai aos poucos, depois da resposta.
  after(drenarFila);

  const selo = lead ? seloDoLead(lead) : undefined;
  return NextResponse.json({ origem, ...(aviso ? { aviso } : {}), ...(selo ? { lead: selo } : {}), ...resposta });
}

type Saida = { resposta: Resposta; origem: "modelo" | "cache" | "estatico"; aviso?: string };

async function responder(request: NextRequest, recurso: (typeof RECURSOS)[string], entrada: never): Promise<Saida> {
  const estatico = (motivo: keyof typeof AVISOS): Saida => ({
    resposta: recurso.estatico(entrada),
    origem: "estatico",
    aviso: AVISOS[motivo],
  });
  if (!ativo()) return estatico("desligado");
  // ADR-039 (ideia 8): robô e agente não gastam modelo nem cota de gente.
  if (pareceRobo(request.headers.get("user-agent"))) return estatico("robo");
  if (recurso.exigeCredito && process.env.GERATIVO_AUDITORIA !== "1") return estatico("credito");

  try {
    const { visitante, rede } = await identidadesDe(ipDe(request), request.headers.get("user-agent") ?? "");

    const negadoPedido = await consumirPedido(visitante, rede);
    if (negadoPedido) return estatico(negadoPedido);

    const chave = chaveDeCache(recurso.id, recurso.versao, entrada);
    const emCache = await lerCache(chave);
    // ADR-041: o cache também passa pela limpeza (o que foi gravado antes dela, inclusive).
    if (emCache) return { resposta: seguro(recurso, emCache), origem: "cache" };

    const negadoChamada = await consumirChamada(visitante);
    if (negadoChamada) return estatico(negadoChamada);

    let extra: string | undefined;
    if (recurso.enriquecer) {
      try {
        extra = await recurso.enriquecer(entrada);
      } catch (erro) {
        if (erro instanceof PaginaInacessivel) return estatico("pagina");
        throw erro;
      }
    }
    const { sistema, usuario } = recurso.prompt(entrada, extra);
    const { resposta, modelo } = await gerar(
      { sistema, usuario, esquema: esquemaDeResposta(recurso.tipos, recurso.maxBlocos), nome: recurso.id },
      async () => (await consumirChamada(visitante)) === null,
    );
    const limpa = seguro(recurso, resposta);
    await gravarCache(chave, recurso.id, limpa, modelo);
    return { resposta: limpa, origem: "modelo" };
  } catch (erro) {
    // Só o nome: a mensagem pode trazer pedaço do prompt ou da resposta do provedor.
    console.error("[gerativo] falhou", (erro as Error)?.name ?? "desconhecido");
    return estatico("falha");
  }
}

/**
 * ADR-041: tira link, e-mail, telefone e documento do TEXTO gerado e revalida contra o
 * catálogo do recurso (a troca pode mudar tamanho). Não passou? Lança, e vira estático.
 */
function seguro(recurso: (typeof RECURSOS)[string], resposta: Resposta): Resposta {
  return esquemaDeResposta(recurso.tipos, recurso.maxBlocos).parse(limparSaida(resposta)) as Resposta;
}

/** Só o caminho, curto. Referer malformado (é cabeçalho do cliente) não pode derrubar a rota. */
function paginaDe(referer: string | null): string {
  try {
    return new URL(referer ?? "/", "https://x").pathname.slice(0, 80);
  } catch {
    return "/";
  }
}
