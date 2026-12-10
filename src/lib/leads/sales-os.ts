import "server-only";

import { randomBytes } from "node:crypto";

import { assinar, ID_EXTERNO } from "./assinatura";

/**
 * O adaptador do card de lead no Sales do OS (ADR-037 do site · OS PR #101).
 *
 * ⛔ Condição da Manu (09/12): nada que dê acesso à base de operação nem ao Portinari. Por
 *    isso o site só conhece UM segredo HMAC (`SALES_LEADS_SEGREDO`), que vale só para estas
 *    duas rotas. Do lado do OS a rota roda em contêiner próprio, com banco próprio
 *    (`sales_leads`) e um papel que só insere. Daqui não sai leitura, listagem nem exclusão.
 *
 * Contrato FECHADO: campo desconhecido volta 422, e texto com e-mail ou telefone volta
 * `texto_com_contato`. Por isso o texto livre já chega aqui limpo (`limparTexto`).
 *
 * Assinatura: `X-Caaju-Carimbo: <unix s>` e `X-Caaju-Assinatura: sha256=<hex>` sobre
 * `carimbo + "." + corpo`. O OS recusa carimbo com mais de 5 minutos de diferença.
 *
 * Falha nunca chega ao visitante: sem segredo, ou com o OS fora do ar, a função devolve
 * `null` e o site segue. O `idExterno` é a chave de idempotência — reenviar não duplica.
 */

const BASE = process.env.SALES_LEADS_URL ?? "https://os.caaju.com.br/sales/api/leads";
const TEMPO_MAXIMO_MS = 5_000;

export { ID_EXTERNO };

export const novoIdExterno = () => `site_${randomBytes(12).toString("hex")}`;

export type RespostaDoSales = { leadId: string; status: "criado" | "repetido" | "registrado" };

export type Briefing = {
  frente: string;
  porte: string;
  designHoje: string;
  dor: string;
  objetivo: string;
};

export type NovoLead = {
  idExterno: string;
  origem: `site:${string}`;
  criadoEm: string;
  briefing: Briefing;
  escopo: { blocos: unknown[] };
  trafego: { pagina: string };
};

export type EventoDoLead =
  | {
      tipo: "agendou";
      em: string;
      contato: { nome: string; email: string; empresa: string };
      reuniao: string;
    }
  | { tipo: "auditoria"; em: string; url: string; resultado: { blocos: unknown[] } };

/** `falhou` = OS fora ou rede (vale tentar de novo); `recusado` = o contrato disse não. */
export type Envio = { ok: RespostaDoSales } | { erro: "sem-segredo" | "recusado" | "falhou" };

export async function enviarBruto(caminho: string, dados: unknown): Promise<Envio> {
  const segredo = process.env.SALES_LEADS_SEGREDO;
  if (!segredo) return { erro: "sem-segredo" };

  const corpo = JSON.stringify(dados);
  for (let tentativa = 1; tentativa <= 2; tentativa++) {
    const carimbo = String(Math.floor(Date.now() / 1000));
    try {
      const r = await fetch(`${BASE}${caminho}`, {
        method: "POST",
        signal: AbortSignal.timeout(TEMPO_MAXIMO_MS),
        headers: {
          "Content-Type": "application/json",
          "X-Caaju-Carimbo": carimbo,
          "X-Caaju-Assinatura": assinar(corpo, carimbo, segredo),
        },
        body: corpo,
      });
      if (r.ok) return { ok: (await r.json()) as RespostaDoSales };
      // 4xx é o contrato dizendo não: repetir não muda a resposta.
      if (r.status < 500) {
        console.error("[sales-os] recusado", r.status);
        return { erro: "recusado" };
      }
    } catch (erro) {
      console.error("[sales-os] falhou", (erro as Error)?.name ?? "desconhecido");
    }
  }
  return { erro: "falhou" };
}

async function enviar(caminho: string, dados: unknown): Promise<RespostaDoSales | null> {
  const r = await enviarBruto(caminho, dados);
  return "ok" in r ? r.ok : null;
}

export const criarLead = (lead: NovoLead) => enviar("", lead);

export function registrarEvento(idExterno: string, evento: EventoDoLead) {
  if (!ID_EXTERNO.test(idExterno)) return Promise.resolve(null);
  return enviar(`/${idExterno}/eventos`, evento);
}
