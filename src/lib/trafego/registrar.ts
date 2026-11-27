import "server-only";

import { createHash, randomBytes } from "node:crypto";
import { FieldValue } from "firebase-admin/firestore";

import { adminDb } from "@/lib/firebase/admin";
import { listCases } from "@/lib/cases";
import { disciplines } from "@/content/disciplines";
import { rotasPublicas } from "@/lib/rotas-publicas";
import { diaDe, ehRobo, hostValido, origemDe, paginaDe, type Tipo } from "./classificar";

/**
 * Grava uma página vista como CONTADOR do dia (ADR-033 do site · ADR-0087 do OS).
 *
 * Coleções, todas no Firestore do site e todas negadas ao cliente pelo `firestore.rules`:
 * - `trafego/{dia}`: os contadores. É o único documento que o Sales do OS lê.
 * - `trafego/{dia}/visitantes/{hash}`: existe para contar o visitante uma vez no dia.
 * - `trafego/{dia}/vistos/{hash}`: existe para contar a página uma vez por visitante no dia.
 * - `trafegoSal/{dia}`: o sal do dia.
 *
 * O visitante é `sha256(sal do dia + IP + user-agent)`. O sal, os visitantes e os vistos
 * morrem por TTL (`deleteAfter`, ver `firestore.indexes.json`) dois dias depois; sem o sal,
 * o hash de ontem não volta a ser IP. Nenhum IP, user-agent ou referer é gravado.
 *
 * ⚠️ Por que "uma vez por visitante, página e dia" e não toda página vista: é o teto
 *    estrutural do abuso. Sem ele, quem quisesse inflar o número (ou a conta do Firestore)
 *    só repetiria o POST. Com ele, cada par IP + user-agent soma no máximo uma vez cada rota
 *    conhecida por dia — e a lista de rotas é finita. O preço é que recarregar a página não
 *    conta, e o painel chama isso de "páginas vistas únicas".
 */

/** Dois dias: o de hoje inteiro mais a virada, para o TTL nunca apagar o sal em uso. */
const VIDA_DO_EFEMERO_MS = 2 * 24 * 60 * 60 * 1000;

let casesEmCache: { ate: number; slugs: Set<string> } | null = null;

/**
 * Os slugs publicados, lidos no máximo uma vez por hora por instância: é o mesmo
 * `revalidate` do `/work`, então um case novo vira chave quando também aparece lá.
 */
async function slugsPublicados(): Promise<Set<string>> {
  const agora = Date.now();
  if (casesEmCache && casesEmCache.ate > agora) return casesEmCache.slugs;
  const slugs = new Set((await listCases()).map((c) => c.slug));
  casesEmCache = { ate: agora + 60 * 60 * 1000, slugs };
  return slugs;
}

async function salDoDia(dia: string, agora: Date): Promise<string> {
  const ref = adminDb().collection("trafegoSal").doc(dia);
  return adminDb().runTransaction(async (tx) => {
    const atual = (await tx.get(ref)).data()?.sal as string | undefined;
    if (atual) return atual;
    const sal = randomBytes(32).toString("hex");
    tx.create(ref, { sal, deleteAfter: new Date(agora.getTime() + VIDA_DO_EFEMERO_MS) });
    return sal;
  });
}

const hash = (...partes: string[]) => createHash("sha256").update(partes.join("\u0000")).digest("hex");

/** `create` que devolve se criou. Já existir é o caso normal, não erro. */
async function criarSeNovo(ref: FirebaseFirestore.DocumentReference, deleteAfter: Date): Promise<boolean> {
  try {
    await ref.create({ deleteAfter });
    return true;
  } catch (erro) {
    // 6 = ALREADY_EXISTS no gRPC do Firestore.
    if ((erro as { code?: number }).code === 6) return false;
    throw erro;
  }
}

export type PaginaVista = {
  caminho: unknown;
  referer: unknown;
  temUtm: boolean;
  webdriver: unknown;
  ip: string;
  userAgent: string | null;
  hostDoSite: string;
};

export async function registrarPaginaVista(vista: PaginaVista, agora = new Date()): Promise<void> {
  const pagina = paginaDe(vista.caminho, {
    fixas: new Set(rotasPublicas.map((r) => r.path || "/")),
    cases: await slugsPublicados(),
    servicos: new Set(disciplines.map((d) => d.slug)),
  });
  const tipo: Tipo = ehRobo(vista.userAgent, vista.webdriver) ? "robo" : "humano";
  const origem = origemDe({ referer: hostValido(vista.referer), hostDoSite: vista.hostDoSite, temUtm: vista.temUtm });

  const dia = diaDe(agora);
  const deleteAfter = new Date(agora.getTime() + VIDA_DO_EFEMERO_MS);
  const visitante = hash(await salDoDia(dia, agora), vista.ip, vista.userAgent ?? "");
  const doDia = adminDb().collection("trafego").doc(dia);

  if (!(await criarSeNovo(doDia.collection("vistos").doc(hash(visitante, pagina)), deleteAfter))) return;
  const novo = await criarSeNovo(doDia.collection("visitantes").doc(visitante), deleteAfter);

  const um = FieldValue.increment(1);
  await doDia.set(
    {
      dia,
      [tipo]: {
        paginas: um,
        ...(novo ? { visitantes: um } : {}),
        origem: { [origem]: um },
        pagina: { [pagina]: um },
      },
      atualizadoEm: agora,
    },
    { merge: true },
  );
}
