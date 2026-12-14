import { createHash, createHmac, randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

import { assinar } from "../leads/assinatura.ts";

/**
 * Contrato do controle de acesso aos cases com o Sales do OS (ADR-043). Puro: sem
 * `server-only` e sem Firestore, para o teste rodar direto no Node.
 *
 * Quem manda é o Sales: ele escolhe o modo de cada case e decide os pedidos de aprovação.
 * O site só OBEDECE ao que chega assinado e confere tudo no servidor. Nada que o navegador
 * mande vira concessão: não existe flag no front, existe documento no Firestore de operação
 * (regras deny-all) que só o servidor escreve depois de conferir a assinatura do OS.
 *
 * Direção OS → site: `SALES_ACESSO_SEGREDO`, separado do `SALES_LEADS_SEGREDO` (site → OS).
 * Vazar o segredo de leads do site não deixa ninguém aprovar acesso a case.
 */

export const MODOS = ["livre", "magic-link", "senha", "aprovacao"] as const;
export type Modo = (typeof MODOS)[number];

/** `sem-material`: o case não tem camada privada (o `deepAccess: "open"` antigo, ex.: casamento). */
export type Politica = { modo: Modo | "sem-material"; epoca: number; senhaHash?: string; atualizadoEm?: string };

export const SLUG = /^[a-z0-9-]{1,80}$/;
export const ID_EVENTO = /^evt_[A-Za-z0-9_-]{8,64}$/;
export const PEDIDO_ID = /^acs_[a-f0-9]{24}$/;
export const DECISOES = ["aprovado", "negado", "revogado"] as const;
export type Decisao = (typeof DECISOES)[number];

const JANELA_S = 300;

/** Assinatura do OS: HMAC-SHA256 sobre `carimbo + "." + corpo`, igual ao contrato de leads. */
export function assinaturaValida(
  corpo: string,
  carimbo: string | null,
  assinatura: string | null,
  segredo: string,
  agoraMs = Date.now(),
): boolean {
  if (!carimbo || !assinatura || !/^\d{1,12}$/.test(carimbo)) return false;
  if (Math.abs(Math.floor(agoraMs / 1000) - Number(carimbo)) > JANELA_S) return false;
  const esperado = Buffer.from(assinar(corpo, carimbo, segredo));
  const recebido = Buffer.from(assinatura);
  return recebido.length === esperado.length && timingSafeEqual(recebido, esperado);
}

const ehData = (v: unknown): v is string => typeof v === "string" && v.length <= 40 && !Number.isNaN(Date.parse(v));
const soEstas = (o: Record<string, unknown>, chaves: string[]) => Object.keys(o).every((k) => chaves.includes(k));

export type EventoPolitica = {
  idEvento: string;
  caseSlug: string;
  modo: Modo;
  epoca: number;
  atualizadoEm: string;
  senhaHash?: string;
};

/** Contrato FECHADO: campo desconhecido, tipo errado ou combinação inválida = `null` (422). */
export function lerEventoPolitica(dados: unknown): EventoPolitica | null {
  if (!dados || typeof dados !== "object" || Array.isArray(dados)) return null;
  const o = dados as Record<string, unknown>;
  if (!soEstas(o, ["idEvento", "caseSlug", "modo", "epoca", "atualizadoEm", "senhaHash"])) return null;
  const { idEvento, caseSlug, modo, epoca, atualizadoEm, senhaHash } = o;
  if (typeof idEvento !== "string" || !ID_EVENTO.test(idEvento)) return null;
  if (typeof caseSlug !== "string" || !SLUG.test(caseSlug)) return null;
  if (typeof modo !== "string" || !(MODOS as readonly string[]).includes(modo)) return null;
  if (typeof epoca !== "number" || !Number.isSafeInteger(epoca) || epoca < 0) return null;
  if (!ehData(atualizadoEm)) return null;
  if (modo === "senha") {
    if (typeof senhaHash !== "string" || !lerHash(senhaHash)) return null;
  } else if (senhaHash !== undefined) {
    // Hash de senha só viaja com o modo senha: nada de segredo sobrando no banco.
    return null;
  }
  return { idEvento, caseSlug, modo: modo as Modo, epoca, atualizadoEm, ...(modo === "senha" && { senhaHash: senhaHash as string }) };
}

export type EventoDecisao = { idEvento: string; pedidoId: string; decisao: Decisao; em: string };

export function lerEventoDecisao(dados: unknown): EventoDecisao | null {
  if (!dados || typeof dados !== "object" || Array.isArray(dados)) return null;
  const o = dados as Record<string, unknown>;
  if (!soEstas(o, ["idEvento", "pedidoId", "decisao", "em"])) return null;
  const { idEvento, pedidoId, decisao, em } = o;
  if (typeof idEvento !== "string" || !ID_EVENTO.test(idEvento)) return null;
  if (typeof pedidoId !== "string" || !PEDIDO_ID.test(pedidoId)) return null;
  if (typeof decisao !== "string" || !(DECISOES as readonly string[]).includes(decisao)) return null;
  if (!ehData(em)) return null;
  return { idEvento, pedidoId, decisao: decisao as Decisao, em };
}

/**
 * Um pedido por pessoa por case: o id é derivado de `uid` + slug. O OS só devolve o
 * `pedidoId`; quem é a pessoa e qual é o case o site lê do PRÓPRIO documento. Assim uma
 * decisão assinada nunca consegue apontar para um uid ou case escolhido por fora.
 */
export const pedidoIdDe = (uid: string, slug: string) =>
  `acs_${createHash("sha256").update(`${uid}|${slug}`).digest("hex").slice(0, 24)}`;

// ── Senha ────────────────────────────────────────────────────────────────────
//
// O site NUNCA recebe a senha em claro: o Sales manda `scrypt$N$r$p$sal$hash` (base64url,
// chave de 32 bytes). O teto de N impede que um hash malicioso vire negação de serviço.

const scrypt = promisify(scryptCb) as (s: string, sal: Buffer, n: number, o: object) => Promise<Buffer>;
const B64U = /^[A-Za-z0-9_-]+$/;

function lerHash(h: string) {
  if (h.length > 200) return null;
  const [alg, n, r, p, sal, chave, ...resto] = h.split("$");
  if (alg !== "scrypt" || resto.length || !sal || !chave || !B64U.test(sal) || !B64U.test(chave)) return null;
  const N = Number(n), R = Number(r), P = Number(p);
  const potenciaDe2 = Number.isInteger(N) && N >= 16384 && N <= 131072 && (N & (N - 1)) === 0;
  if (!potenciaDe2 || R !== 8 || P !== 1) return null;
  const s = Buffer.from(sal, "base64url"), k = Buffer.from(chave, "base64url");
  if (s.length < 16 || k.length !== 32) return null;
  return { N, R, P, s, k };
}

export async function senhaConfere(senha: string, hash: string | undefined): Promise<boolean> {
  const h = hash ? lerHash(hash) : null;
  if (!h || typeof senha !== "string" || !senha || senha.length > 200) return false;
  const obtido = await scrypt(senha.normalize("NFC"), h.s, 32, { N: h.N, r: h.R, p: h.P, maxmem: 256 * 1024 * 1024 });
  return timingSafeEqual(obtido, h.k);
}

/** Referência do formato, usada no teste e copiada no prompt do Sales. */
export async function gerarHashDeSenha(senha: string, N = 32768): Promise<string> {
  const sal = randomBytes(16);
  const k = await scrypt(senha.normalize("NFC"), sal, 32, { N, r: 8, p: 1, maxmem: 256 * 1024 * 1024 });
  return `scrypt$${N}$8$1$${sal.toString("base64url")}$${k.toString("base64url")}`;
}

// ── Passe de senha ──────────────────────────────────────────────────────────
//
// Quem acerta a senha leva um cookie HttpOnly assinado pelo site: slug, época da política,
// validade e o e-mail que digitou (vai na marca d'água). Trocar a senha no Sales sobe a época
// e derruba todos os passes daquele case na requisição seguinte.

export type Passe = { s: string; e: number; x: number; m: string };
export const VALIDADE_PASSE_S = 7 * 24 * 3600;
const MAX_PASSES = 20;

const seloDoPasse = (conteudo: string, chave: string) =>
  createHmac("sha256", chave).update(`passe.${conteudo}`).digest("base64url");

export function abrirPasses(valor: string | undefined, chave: string, agoraMs = Date.now()): Passe[] {
  if (!valor || valor.length > 4096) return [];
  const [conteudo, selo, ...resto] = valor.split(".");
  if (resto.length || !conteudo || !selo) return [];
  const esperado = Buffer.from(seloDoPasse(conteudo, chave));
  const recebido = Buffer.from(selo);
  if (recebido.length !== esperado.length || !timingSafeEqual(recebido, esperado)) return [];
  try {
    const lista = JSON.parse(Buffer.from(conteudo, "base64url").toString("utf8")) as Passe[];
    const agora = Math.floor(agoraMs / 1000);
    return Array.isArray(lista) ? lista.filter((p) => p && SLUG.test(p.s) && p.x > agora) : [];
  } catch {
    return [];
  }
}

export function selarPasses(passes: Passe[], chave: string): string {
  const conteudo = Buffer.from(JSON.stringify(passes.slice(-MAX_PASSES))).toString("base64url");
  return `${conteudo}.${seloDoPasse(conteudo, chave)}`;
}

/** Junta um passe novo: substitui o do mesmo case, mantém os outros. */
export function comPasse(passes: Passe[], novo: Passe): Passe[] {
  return [...passes.filter((p) => p.s !== novo.s), novo];
}
