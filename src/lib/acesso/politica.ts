import "server-only";

import { createHmac } from "node:crypto";

import { adminDb } from "@/lib/firebase/admin";
import { getCase } from "@/lib/cases";

import type { EventoPolitica, Politica } from "./contrato.ts";

/**
 * Política de acesso de cada case (ADR-043). Mora em `casePolicies/{slug}` no Firestore de
 * operação, separada do documento do case: o `npm run seed` reescreve `cases/*` e não pode
 * apagar o que a Manu decidiu no Sales.
 *
 * Sem política vinda do Sales, vale o `deepAccess` do seed, como sempre foi:
 *   gated → magic-link · private → aprovacao · open → sem-material (sem camada privada).
 */

const COLECAO = "casePolicies";

export async function politicaDoCase(slug: string): Promise<Politica | null> {
  const caso = await getCase(slug); // sem `deepBlocks`: nada restrito é lido aqui
  if (!caso) return null;

  const snap = await adminDb().collection(COLECAO).doc(slug).get();
  const salvo = snap.data() as Politica | undefined;
  if (salvo?.modo) return salvo;

  const legado: Record<string, Politica["modo"]> = { gated: "magic-link", private: "aprovacao", open: "sem-material" };
  return { modo: legado[caso.deepAccess] ?? "aprovacao", epoca: 0 };
}

/**
 * Grava a política que o Sales mandou. Fora de ordem não sobrescreve: se o que está salvo
 * é mais novo (`atualizadoEm`), o evento velho é ignorado. Época nunca desce.
 */
export async function salvarPolitica(e: EventoPolitica): Promise<"gravado" | "antigo"> {
  const ref = adminDb().collection(COLECAO).doc(e.caseSlug);
  return adminDb().runTransaction(async (tx) => {
    const atual = (await tx.get(ref)).data() as Politica | undefined;
    if (atual?.atualizadoEm && Date.parse(atual.atualizadoEm) > Date.parse(e.atualizadoEm)) return "antigo";
    if (atual && e.epoca < atual.epoca) return "antigo";
    tx.set(ref, {
      modo: e.modo,
      epoca: e.epoca,
      atualizadoEm: e.atualizadoEm,
      // Sem `merge`: trocar de senha para outro modo apaga o hash.
      ...(e.senhaHash && { senhaHash: e.senhaHash }),
      recebidoEm: new Date(),
    });
    return "gravado";
  });
}

/**
 * Anti-replay: cada `idEvento` do OS vale uma vez. `create()` falha se o documento existe.
 * Vive um dia (TTL `deleteAfter`), bem mais que a janela de 5 minutos do carimbo.
 */
export async function eventoNovo(idEvento: string): Promise<boolean> {
  try {
    await adminDb()
      .collection("salesEvents")
      .doc(idEvento)
      .create({ em: new Date(), deleteAfter: new Date(Date.now() + 24 * 3600 * 1000) });
    return true;
  } catch (erro) {
    if ((erro as { code?: number }).code === 6) return false; // ALREADY_EXISTS
    throw erro;
  }
}

/** Se o evento falhou do nosso lado (500), libera o id para o reenvio do OS funcionar. */
export async function esquecerEvento(idEvento: string) {
  await adminDb().collection("salesEvents").doc(idEvento).delete().catch(() => {});
}

export const segredoDoSales = () => process.env.SALES_ACESSO_SEGREDO || null;

/** Chave dos passes de senha, derivada do segredo do Sales com rótulo próprio. */
export function chaveDoPasse(): string | null {
  const s = segredoDoSales();
  return s ? createHmac("sha256", s).update("caaju:passe-de-senha").digest("hex") : null;
}

export const COOKIE_PASSE = "caaju_passe";
