import "server-only";

import { createHash, randomBytes } from "node:crypto";

import { configurado, dbGerativo } from "./firebase";
import type { Resposta } from "./catalogo";

/**
 * As travas de custo da experiência gerativa (ADR-036). A Manu odeia surpresa de conta,
 * então cada pedido passa por QUATRO portas antes de chegar no modelo:
 *
 * 1. **Kill-switch** — `GERATIVO_ATIVO=1` na Vercel. Sem ele (ou sem banco, ou sem chave
 *    do OpenRouter), a rota devolve o conteúdo estático e não toca em nada.
 * 2. **Pedidos por visitante e dia** (`GERATIVO_PEDIDOS_POR_VISITANTE`, padrão 20) — vale
 *    até para resposta em cache, porque cache também é leitura paga no Firestore.
 * 3. **Cache** — mesma pergunta, mesmo recurso, mesma versão de prompt: devolve o que já foi
 *    gerado, por até 30 dias. Não gasta chamada.
 * 4. **Chamadas ao modelo** — por visitante (`GERATIVO_CHAMADAS_POR_VISITANTE`, padrão 3)
 *    e no site inteiro (`GERATIVO_TETO_DIARIO`, padrão 40). O teto global fica ABAIXO dos
 *    50/dia que o OpenRouter dá de graça sem crédito, para sobrar folga para teste.
 *
 * Tudo no banco APARTADO (`firebase.ts`), e tudo com `deleteAfter` para o TTL limpar.
 * Falhou o Firestore? Nega (fail closed), igual ao `lib/rate-limit.ts`.
 */

const DIA_MS = 24 * 60 * 60 * 1000;
const VIDA_DO_CACHE_MS = 30 * DIA_MS;
const VIDA_DO_EFEMERO_MS = 2 * DIA_MS;

const numero = (nome: string, padrao: number) => {
  const valor = Number(process.env[nome]);
  return Number.isFinite(valor) && valor >= 0 ? valor : padrao;
};

export function ativo(): boolean {
  return process.env.GERATIVO_ATIVO === "1" && configurado() && Boolean(process.env.OPENROUTER_API_KEY);
}

const sha256 = (...partes: string[]) => createHash("sha256").update(partes.join("\u0000")).digest("hex");

const diaDe = (agora: Date) => agora.toISOString().slice(0, 10);

export function chaveDeCache(recurso: string, versao: string, entrada: unknown): string {
  return sha256(recurso, versao, JSON.stringify(entrada));
}

/**
 * O visitante é `sha256(sal do dia + IP + user-agent)`, como no contador de tráfego
 * (ADR-033), mas com sal PRÓPRIO no banco gerativo: os dois hashes não se cruzam.
 */
export async function visitanteDe(ip: string, userAgent: string, agora = new Date()): Promise<string> {
  return sha256(await salDoDia(agora), ip, userAgent);
}

/**
 * ADR-041: a REDE é o mesmo hash sem o user-agent. Trocar de user-agent a cada pedido cria
 * um "visitante" novo e fura a cota dele; a cota da rede não deixa. Fica bem acima da cota
 * de visitante, para não pegar escritório ou 4G que divide IP.
 */
export async function identidadesDe(ip: string, userAgent: string, agora = new Date()) {
  const sal = await salDoDia(agora);
  return { visitante: sha256(sal, ip, userAgent), rede: sha256(sal, "rede", ip) };
}

async function salDoDia(agora: Date): Promise<string> {
  const db = dbGerativo();
  const dia = diaDe(agora);
  const ref = db.collection("sal").doc(dia);
  return db.runTransaction(async (tx) => {
    const atual = (await tx.get(ref)).data()?.sal as string | undefined;
    if (atual) return atual;
    const novo = randomBytes(32).toString("hex");
    tx.create(ref, { sal: novo, deleteAfter: new Date(agora.getTime() + VIDA_DO_EFEMERO_MS) });
    return novo;
  });
}

export type Negado = "pedidos" | "chamadas" | "teto" | "falha";

/** Soma um no contador e diz se cabia. Uma transação só, para dois pedidos simultâneos não passarem juntos. */
async function consumir(
  contadores: Array<{ colecao: string; id: string; limite: number; motivo: Negado }>,
  agora: Date,
): Promise<Negado | null> {
  const db = dbGerativo();
  const deleteAfter = new Date(agora.getTime() + VIDA_DO_EFEMERO_MS);
  try {
    return await db.runTransaction(async (tx) => {
      const refs = contadores.map((c) => db.collection(c.colecao).doc(c.id));
      const atuais = await Promise.all(refs.map((r) => tx.get(r)));
      for (const [i, c] of contadores.entries()) {
        if (((atuais[i].data()?.total as number | undefined) ?? 0) >= c.limite) return c.motivo;
      }
      for (const [i, r] of refs.entries()) {
        tx.set(r, { total: ((atuais[i].data()?.total as number | undefined) ?? 0) + 1, deleteAfter }, { merge: true });
      }
      return null;
    });
  } catch (erro) {
    console.error("[gerativo] falha nas guardas", (erro as Error)?.name ?? "desconhecido");
    return "falha";
  }
}

export function consumirPedido(visitante: string, rede: string, agora = new Date()) {
  const dia = diaDe(agora);
  return consumir(
    [
      { colecao: "pedidos", id: `${dia}_${visitante}`, limite: numero("GERATIVO_PEDIDOS_POR_VISITANTE", 20), motivo: "pedidos" },
      { colecao: "pedidos", id: `${dia}_rede_${rede}`, limite: numero("GERATIVO_PEDIDOS_POR_REDE", 80), motivo: "pedidos" },
    ],
    agora,
  );
}

/**
 * ADR-041: card no Sales do OS tem cota PRÓPRIA, que vale com o gerador ligado ou desligado
 * (com ele desligado não passava por cota nenhuma). Por rede e no site inteiro: sem isto,
 * um script enche o funil da Manu de card falso. Sem banco gerativo, não cria (fail closed).
 */
export async function consumirLead(ip: string, agora = new Date()): Promise<boolean> {
  if (!configurado()) return false;
  try {
    const { rede } = await identidadesDe(ip, "", agora);
    const dia = diaDe(agora);
    const negado = await consumir(
      [
        { colecao: "leads", id: `${dia}_${rede}`, limite: numero("GERATIVO_LEADS_POR_REDE", 3), motivo: "pedidos" },
        { colecao: "leads", id: dia, limite: numero("GERATIVO_LEADS_POR_DIA", 30), motivo: "teto" },
      ],
      agora,
    );
    return negado === null;
  } catch {
    return false;
  }
}

export function consumirChamada(visitante: string, agora = new Date()) {
  const dia = diaDe(agora);
  return consumir(
    [
      { colecao: "chamadas", id: `${dia}_${visitante}`, limite: numero("GERATIVO_CHAMADAS_POR_VISITANTE", 3), motivo: "chamadas" },
      { colecao: "orcamento", id: dia, limite: numero("GERATIVO_TETO_DIARIO", 40), motivo: "teto" },
    ],
    agora,
  );
}

export async function lerCache(chave: string): Promise<Resposta | null> {
  try {
    const snap = await dbGerativo().collection("cache").doc(chave).get();
    return (snap.data()?.resposta as Resposta | undefined) ?? null;
  } catch {
    return null;
  }
}

export async function gravarCache(chave: string, recurso: string, resposta: Resposta, modelo: string, agora = new Date()) {
  try {
    await dbGerativo()
      .collection("cache")
      .doc(chave)
      .set({ recurso, resposta, modelo, criadoEm: agora, deleteAfter: new Date(agora.getTime() + VIDA_DO_CACHE_MS) });
  } catch (erro) {
    // Cache que não gravou custa uma chamada a mais da próxima vez; não derruba a resposta.
    console.error("[gerativo] cache não gravou", (erro as Error)?.name ?? "desconhecido");
  }
}
