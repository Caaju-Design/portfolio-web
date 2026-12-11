import "server-only";

import { lookup } from "node:dns";
import { request } from "node:https";
import type { LookupFunction } from "node:net";

import { enderecoProibido, urlAceita } from "./url-segura";

/**
 * Busca a página da auditoria-relâmpago (ideia 7, ADR-040) com trava de SSRF.
 *
 * 🔴 A trava roda NA HORA DE CONECTAR (`lookup` do `https.request`), não antes: o mesmo
 *    endereço validado é o que recebe a conexão. Checar o DNS antes e deixar o `fetch`
 *    resolver de novo abriria a janela de DNS rebinding.
 *
 * 🔴 Só `https`, só porta 443, sem usuário/senha, sem IP literal, e nenhum endereço
 *    privado, local, de metadados de nuvem ou reservado (`url-segura.ts`).
 *
 * 🔴 Redirecionamento: no máximo 2, e só para o mesmo host (com ou sem `www.`). Cada salto
 *    passa pela mesma trava. Redirect para fora para a auditoria.
 *
 * ⚠️ Teto de 5 s e 512 KiB, e só `text/html`. O que volta é TEXTO extraído e limpo, nunca
 *    o HTML: título, descrição, cabeçalhos, textos de botão e uns contadores.
 */

export class PaginaInacessivel extends Error {
  name = "PaginaInacessivel";
}

const TEMPO_MS = 5_000;
/**
 * ADR-041: o `timeout` do `https.request` é de OCIOSIDADE — um servidor que pinga um byte a
 * cada 4 s seguraria a função por minutos. Este é o teto do pedido inteiro.
 */
const TEMPO_TOTAL_MS = 8_000;
const MAX_BYTES = 512 * 1024;
const MAX_SALTOS = 2;

const lookupSeguro: LookupFunction = (host, opcoes, pronto) => {
  lookup(host, { ...opcoes, all: true }, (erro, enderecos) => {
    if (erro) return pronto(erro, "", 4);
    const lista = (enderecos as unknown as { address: string; family: number }[]) ?? [];
    if (!lista.length || lista.some((e) => enderecoProibido(e.address))) {
      return pronto(new PaginaInacessivel("endereço proibido"), "", 4);
    }
    const [primeiro] = lista;
    if ((opcoes as { all?: boolean }).all) return (pronto as unknown as (e: null, l: typeof lista) => void)(null, lista);
    pronto(null, primeiro.address, primeiro.family);
  });
};

function umaVez(url: URL): Promise<{ status: number; local?: string; html?: string }> {
  return new Promise((resolver, rejeitar) => {
    const req = request(
      url,
      {
        method: "GET",
        lookup: lookupSeguro,
        timeout: TEMPO_MS,
        headers: {
          "User-Agent": "CaajuQuickAudit/1.0 (+https://caaju.com.br/agents.json)",
          Accept: "text/html",
          "Accept-Encoding": "identity",
        },
      },
      (res) => {
        const status = res.statusCode ?? 0;
        if (status >= 300 && status < 400) {
          res.resume();
          return resolver({ status, local: res.headers.location });
        }
        const tipo = String(res.headers["content-type"] ?? "");
        if (status !== 200 || !tipo.includes("text/html")) {
          res.resume();
          return rejeitar(new PaginaInacessivel(`status ${status}`));
        }
        let total = 0;
        const partes: Buffer[] = [];
        res.on("data", (pedaco: Buffer) => {
          total += pedaco.length;
          if (total > MAX_BYTES) {
            partes.push(pedaco.subarray(0, pedaco.length - (total - MAX_BYTES)));
            res.destroy();
            return resolver({ status, html: Buffer.concat(partes).toString("utf8") });
          }
          partes.push(pedaco);
        });
        res.on("end", () => resolver({ status, html: Buffer.concat(partes).toString("utf8") }));
        res.on("error", () => rejeitar(new PaginaInacessivel("leitura")));
      },
    );
    req.on("timeout", () => req.destroy(new PaginaInacessivel("tempo")));
    const prazo = setTimeout(() => req.destroy(new PaginaInacessivel("tempo total")), TEMPO_TOTAL_MS);
    req.on("close", () => clearTimeout(prazo));
    req.on("error", (e) => rejeitar(e instanceof PaginaInacessivel ? e : new PaginaInacessivel("conexão")));
    req.end();
  });
}

const semWww = (h: string) => h.replace(/^www\./, "");

export async function buscarPagina(endereco: string): Promise<string> {
  let url = urlAceita(endereco);
  if (!url) throw new PaginaInacessivel("url");
  const hostOriginal = semWww(url.hostname);

  for (let salto = 0; salto <= MAX_SALTOS; salto++) {
    const r = await umaVez(url);
    if (r.html !== undefined) return r.html;
    if (!r.local) throw new PaginaInacessivel("redirect sem destino");
    const proxima = urlAceita(new URL(r.local, url).toString());
    if (!proxima || semWww(proxima.hostname) !== hostOriginal) throw new PaginaInacessivel("redirect para fora");
    url = proxima;
  }
  throw new PaginaInacessivel("redirects demais");
}
