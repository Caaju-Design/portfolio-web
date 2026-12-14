import { semContato } from "./higiene.ts";
import { NOSSO_DOMINIO } from "./url-segura.ts";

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

/**
 * ADR-042: domínio solto, sem `http` nem `www` ("pague em pix-caaju.com"). Só na VOLTA do
 * modelo: na entrada, o visitante pode citar o próprio site sem problema. Lista fechada de
 * terminações comuns de golpe e de negócio; `caaju.com.br` passa, é a nossa.
 */
const DOMINIO_SOLTO =
  /\b(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+(?:com|net|org|io|co|app|dev|ai|xyz|info|biz|me|site|online|store|shop|link|click|top|live|pro|vip|br|pt|us|uk)(?:\.[a-z]{2})?\b(?:\/\S*)?/gi;

const semDominio = (texto: string) =>
  texto.replace(DOMINIO_SOLTO, (achado) => {
    const host = achado.toLowerCase().split("/")[0].replace(/^www\./, "");
    return host === NOSSO_DOMINIO ? achado : "[link]";
  });

function limpar(valor: unknown, chave?: string): unknown {
  if (typeof valor === "string") return chave && INTOCAVEIS.has(chave) ? valor : semDominio(semContato(valor));
  if (Array.isArray(valor)) return valor.map((v) => limpar(v, chave));
  if (valor && typeof valor === "object") {
    return Object.fromEntries(Object.entries(valor).map(([k, v]) => [k, limpar(v, k)]));
  }
  return valor;
}

export function limparSaida<T>(resposta: T): T {
  return limpar(resposta) as T;
}
