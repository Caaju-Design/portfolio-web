import "server-only";

import { configurado, dbGerativo } from "@/lib/gerativo/firebase";

import { enviarBruto, ID_EXTERNO, type EventoDoLead, type NovoLead } from "./sales-os";

/**
 * Fila de reenvio para o Sales do OS (pendência 47, ADR-040).
 *
 * Se o OS estiver fora (5xx ou rede), o pedido vai para a coleção `fila` do banco GERATIVO
 * (nunca o de operação) e é reenviado depois, aos poucos, a cada pedido gerativo que chega
 * (`after()` na rota): sem cron, sem infra nova. O `idExterno` é idempotente do lado do OS,
 * então reenviar não duplica card.
 *
 * ⛔ Só entra na fila o que NÃO tem contato: criação de lead anônimo e evento `auditoria`.
 *    O evento `agendou` (nome, e-mail, empresa) não é guardado aqui, de propósito: dado de
 *    contato não fica no banco gerativo. Se ele falhar, o convite do Google Calendar continua
 *    sendo a fonte, e o log `[sales-os]` avisa.
 *
 * TTL de 3 dias (`deleteAfter`). Depois de 5 tentativas o item é largado.
 */

const VIDA_MS = 3 * 24 * 60 * 60 * 1000;
const MAX_TENTATIVAS = 5;
const POR_RODADA = 3;

type Item = { caminho: string; dados: unknown; tentativas: number; criadoEm: Date; deleteAfter: Date };

async function guardar(id: string, caminho: string, dados: unknown) {
  if (!configurado()) return false;
  try {
    const agora = new Date();
    await dbGerativo()
      .collection("fila")
      .doc(id)
      .set({ caminho, dados, tentativas: 1, criadoEm: agora, deleteAfter: new Date(agora.getTime() + VIDA_MS) } satisfies Item);
    return true;
  } catch (erro) {
    console.error("[fila] não guardou", (erro as Error)?.name ?? "desconhecido");
    return false;
  }
}

/** Cria o lead; se o OS estiver fora, enfileira. Devolve se o card existe ou vai existir. */
export async function criarLeadComFila(lead: NovoLead): Promise<boolean> {
  const r = await enviarBruto("", lead);
  if ("ok" in r) return true;
  return r.erro === "falhou" ? guardar(lead.idExterno, "", lead) : false;
}

export async function registrarAuditoriaComFila(idExterno: string, evento: Extract<EventoDoLead, { tipo: "auditoria" }>) {
  if (!ID_EXTERNO.test(idExterno)) return false;
  const caminho = `/${idExterno}/eventos`;
  const r = await enviarBruto(caminho, evento);
  if ("ok" in r) return true;
  return r.erro === "falhou" ? guardar(`${idExterno}_auditoria_${Date.parse(evento.em)}`, caminho, evento) : false;
}

/**
 * ADR-042: no máximo uma drenagem por minuto por instância. Sem isto, com o OS fora do ar,
 * cada pedido gerativo (até de robô, que não tem cota) segurava a função por até 10 s
 * tentando o OS: uma enxurrada de pedidos virava conta de função e martelada no OS.
 */
const INTERVALO_MS = 60_000;
let ultimaDrenagem = 0;

/** Reenvia até 3 itens, do mais velho para o mais novo (lead antes do evento dele). */
export async function drenarFila() {
  if (!configurado() || !process.env.SALES_LEADS_SEGREDO) return;
  const agora = Date.now();
  if (agora - ultimaDrenagem < INTERVALO_MS) return;
  ultimaDrenagem = agora;
  try {
    const col = dbGerativo().collection("fila");
    const snap = await col.orderBy("criadoEm").limit(POR_RODADA).get();
    for (const doc of snap.docs) {
      const item = doc.data() as Item;
      const r = await enviarBruto(item.caminho, item.dados);
      if ("ok" in r || ("erro" in r && r.erro === "recusado") || item.tentativas + 1 > MAX_TENTATIVAS) {
        await doc.ref.delete();
      } else {
        await doc.ref.update({ tentativas: item.tentativas + 1 });
        break; // OS ainda fora: não insiste nesta rodada.
      }
    }
  } catch (erro) {
    console.error("[fila] drenar falhou", (erro as Error)?.name ?? "desconhecido");
  }
}
