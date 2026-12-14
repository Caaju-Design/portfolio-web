import { isIP } from "node:net";

import { site } from "../site.ts";

/** O domínio do site (ADR-002: vem de `site.url`), sem `www.`. */
export const NOSSO_DOMINIO = new URL(site.url).hostname.toLowerCase().replace(/^www\./, "");

/**
 * As regras puras da trava de SSRF da auditoria (ADR-040). Separado de `buscar-pagina.ts`
 * para o `node --test` rodar sem rede.
 */

/** Aceita só `https://host[:443]/...`, sem credencial, sem IP literal, com domínio de verdade. */
export function urlAceita(entrada: unknown): URL | null {
  if (typeof entrada !== "string" || entrada.length > 300) return null;
  let url: URL;
  try {
    url = new URL(entrada.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:") return null;
  if (url.username || url.password) return null;
  if (url.port && url.port !== "443") return null;
  const host = url.hostname.toLowerCase().replace(/\.$/, "");
  if (isIP(host.replace(/^\[|\]$/g, ""))) return null;
  if (!host.includes(".")) return null;
  if (/(^|\.)(localhost|local|internal|intranet|lan|home|corp|localdomain|test|invalid|example)$/.test(host)) return null;
  // ADR-041: a auditoria é para o site do visitante, nunca para a nossa própria infra. `os.` e
  // `n8n.` têm IP público (passariam no filtro de IP), então barramos pelo nome: auditar
  // o site, o OS ou o n8n não é caso de uso, e fecha qualquer reflexo de página interna.
  if (host === NOSSO_DOMINIO || host.endsWith(`.${NOSSO_DOMINIO}`)) return null;
  url.hash = "";
  return url;
}

function v4(endereco: string): number[] | null {
  const p = endereco.split(".").map(Number);
  return p.length === 4 && p.every((n) => Number.isInteger(n) && n >= 0 && n <= 255) ? p : null;
}

/** Endereço que a auditoria nunca pode tocar: privado, local, metadados, reservado. */
export function enderecoProibido(endereco: string): boolean {
  let a = endereco.toLowerCase();
  const mapeado = a.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (mapeado) a = mapeado[1];

  const p = v4(a);
  if (p) {
    const [x, y] = p;
    return (
      x === 0 || x === 10 || x === 127 || x >= 224 ||
      (x === 100 && y >= 64 && y <= 127) ||
      (x === 169 && y === 254) ||
      (x === 172 && y >= 16 && y <= 31) ||
      (x === 192 && y === 168) ||
      (x === 192 && y === 0 && p[2] === 0) ||
      (x === 192 && y === 0 && p[2] === 2) ||
      (x === 198 && (y === 18 || y === 19)) ||
      (x === 198 && y === 51 && p[2] === 100) ||
      (x === 203 && y === 0 && p[2] === 113)
    );
  }
  if (isIP(a) === 6) {
    return (
      a === "::" || a === "::1" ||
      /^f[cd]/.test(a) ||          // fc00::/7, rede privada
      /^fe[89ab]/.test(a) ||       // fe80::/10, enlace local
      /^ff/.test(a) ||             // multicast
      a.startsWith("64:ff9b:") ||  // NAT64 pode apontar para privado
      a.startsWith("2001:db8:") || // documentação
      a.startsWith("2002:") ||     // 6to4: carrega um IPv4 dentro (ADR-041)
      /^2001:0?:/.test(a) ||       // Teredo: idem
      a.startsWith("::ffff:")      // IPv4 mapeado em outro formato: na dúvida, não
    );
  }
  return true; // não é IP reconhecível: não conecta
}
