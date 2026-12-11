/**
 * Limpa o texto livre ANTES de ele sair para o modelo (ADR-036, LGPD).
 *
 * O termo pede para a pessoa não digitar dado pessoal; isto aqui é a rede de baixo, para o
 * caso de ela digitar mesmo assim. Tira o que dá para reconhecer por formato: e-mail,
 * telefone, CPF, CNPJ, endereço web e sequência longa de dígitos. Nome próprio não dá para
 * reconhecer com segurança, e por isso o termo continua sendo a primeira linha.
 *
 * Puro e sem dependência: roda no teste com `node --test`.
 */

const SUBSTITUICOES: ReadonlyArray<readonly [RegExp, string]> = [
  // E-mail antes de URL: `ana@empresa.com` também casaria com o domínio.
  [/[^\s@<>()]+@[^\s@<>()]+\.[a-z]{2,}/gi, "[email]"],
  [/\b(?:https?:\/\/|www\.)\S+/gi, "[link]"],
  // CNPJ (00.000.000/0000-00) antes de CPF, que é prefixo de formato parecido.
  [/\b\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2}\b/g, "[documento]"],
  [/\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g, "[documento]"],
  // Telefone: +55 (21) 99999-9999, 21 99999 9999, (21)3333-4444…
  [/(?:\+\d{1,3}[\s.-]?)?(?:\(\d{2,3}\)|\d{2,3})[\s.-]?\d{4,5}[\s.-]?\d{4}\b/g, "[telefone]"],
  // Qualquer outra corrida de 8+ dígitos (cartão, conta, protocolo).
  [/\d[\d\s.-]{7,}\d/g, "[número]"],
];

/** Só as trocas (contato, documento, link), sem cortar nem juntar espaço. */
export function semContato(texto: string): string {
  let saida = texto.normalize("NFKC").replace(/[\u0000-\u001f\u007f]/g, " ");
  for (const [padrao, troca] of SUBSTITUICOES) saida = saida.replace(padrao, troca);
  return saida;
}

export function limparTexto(entrada: unknown, limite: number): string {
  if (typeof entrada !== "string") return "";
  return semContato(entrada).replace(/\s+/g, " ").trim().slice(0, limite);
}
