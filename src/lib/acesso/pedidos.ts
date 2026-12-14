import "server-only";

import { adminDb } from "@/lib/firebase/admin";
import { LEAD_RETENTION_MONTHS, monthsFromNow } from "@/lib/audit";
import { enviarPedidoDeAcesso } from "@/lib/leads/sales-os";

import { pedidoIdDe, type EventoDecisao } from "./contrato.ts";

/**
 * Pedidos de acesso a case em modo `aprovacao` (ADR-043).
 *
 * `caseAccessRequests/{pedidoId}` no Firestore de operação (deny-all para o navegador). O
 * status só muda por aqui, e só depois de uma decisão ASSINADA pelo Sales. Nenhum campo que
 * o visitante mande chega neste documento além de empresa/cargo, que já vêm do lead limpo.
 */

export type StatusDoPedido = "pendente" | "aprovado" | "negado" | "revogado";

type Pedido = {
  uid: string;
  email: string;
  caseSlug: string;
  empresa: string;
  cargo: string;
  status: StatusDoPedido;
  epoca: number;
  /** `Date` ao gravar; o Firestore devolve `Timestamp` ao ler. */
  criadoEm: Date | { toDate(): Date };
  decididoEm?: string;
  enviadoAoSales: boolean;
  deleteAfter: Date;
};

const col = () => adminDb().collection("caseAccessRequests");

export async function lerPedido(uid: string, slug: string) {
  const snap = await col().doc(pedidoIdDe(uid, slug)).get();
  return snap.exists ? (snap.data() as Pedido) : null;
}

/**
 * Abre (ou reaproveita) o pedido da pessoa para o case e avisa o Sales. Na mesma época, um
 * `negado`/`revogado` não volta para a fila sozinho: a Manu muda de ideia pelo Sales. Época
 * nova (a Manu derrubou todo mundo) zera e o pedido volta a `pendente`.
 */
export async function pedirAcesso(input: { uid: string; email: string; caseSlug: string; epoca: number }): Promise<StatusDoPedido> {
  const pedidoId = pedidoIdDe(input.uid, input.caseSlug);
  const ref = col().doc(pedidoId);
  const atual = (await ref.get()).data() as Pedido | undefined;

  if (atual && atual.epoca === input.epoca) {
    if (atual.status === "pendente" && !atual.enviadoAoSales) await avisarSales(pedidoId, atual);
    return atual.status;
  }

  const lead = (await adminDb().collection("leads").doc(Buffer.from(input.email).toString("base64url")).get()).data();
  const agora = new Date();
  const novo: Pedido = {
    uid: input.uid,
    email: input.email,
    caseSlug: input.caseSlug,
    empresa: String(lead?.company ?? "").slice(0, 120),
    cargo: String(lead?.jobTitle ?? "").slice(0, 120),
    status: "pendente",
    epoca: input.epoca,
    criadoEm: agora,
    enviadoAoSales: false,
    deleteAfter: monthsFromNow(LEAD_RETENTION_MONTHS, agora),
  };
  await ref.set(novo);
  await avisarSales(pedidoId, novo);
  return "pendente";
}

/**
 * Se o OS estiver fora, o pedido fica com `enviadoAoSales: false` e é reenviado na próxima
 * vez que a pessoa abrir o case (ela vê "aguardando aprovação"). Não vai para a fila do banco
 * gerativo: tem e-mail, e contato não mora lá (ADR-040).
 */
async function avisarSales(pedidoId: string, p: Pedido) {
  const r = await enviarPedidoDeAcesso({
    pedidoId,
    caseSlug: p.caseSlug,
    email: p.email,
    empresa: p.empresa,
    cargo: p.cargo,
    criadoEm: (p.criadoEm instanceof Date ? p.criadoEm : p.criadoEm.toDate()).toISOString(),
    epoca: p.epoca,
  });
  if ("ok" in r) await col().doc(pedidoId).update({ enviadoAoSales: true });
}

/** Aplica a decisão assinada do Sales. Decisão mais velha que a última aplicada é ignorada. */
export async function aplicarDecisao(e: EventoDecisao): Promise<"aplicado" | "antigo" | "inexistente"> {
  const ref = col().doc(e.pedidoId);
  return adminDb().runTransaction(async (tx) => {
    const p = (await tx.get(ref)).data() as Pedido | undefined;
    if (!p) return "inexistente";
    if (p.decididoEm && Date.parse(p.decididoEm) > Date.parse(e.em)) return "antigo";
    tx.update(ref, { status: e.decisao, decididoEm: e.em, decisaoRecebidaEm: new Date() });
    return "aplicado";
  });
}
