import { semContato } from "./higiene.ts";

/**
 * Limpa a VOLTA do modelo antes de ela aparecer no site ou ir para o card do Sales (ADR-041).
 *
 * A entrada já passa por `limparTexto`, mas o modelo pode ser convencido (pelo visitante ou
 * pela página auditada) a ESCREVER um link, um e-mail ou um telefone: "fale com a gente em
 * golpe@exemplo.com". O catálogo já impede link clicável; isto impede o texto. Troca o que
 * reconhece por `[link]`, `[email]`, `[telefone]`… e o Zod revalida depois.
 *
 * ⚠️ `hex` (paleta) fica de fora: é cor, validada por regex no catálogo.
 *
 * Puro e sem dependência: roda no teste com `node --test`.
 */
const INTOCAVEIS = new Set(["hex", "tipo", "tom", "destino", "papel", "etapa", "atual", "secao", "fonteTitulo", "fonteTexto"]);

function limpar(valor: unknown, chave?: string): unknown {
  if (typeof valor === "string") return chave && INTOCAVEIS.has(chave) ? valor : semContato(valor);
  if (Array.isArray(valor)) return valor.map((v) => limpar(v, chave));
  if (valor && typeof valor === "object") {
    return Object.fromEntries(Object.entries(valor).map(([k, v]) => [k, limpar(v, k)]));
  }
  return valor;
}

export function limparSaida<T>(resposta: T): T {
  return limpar(resposta) as T;
}
