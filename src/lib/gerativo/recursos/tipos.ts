import type { Resposta, TipoDeBloco } from "../catalogo";

/**
 * Um recurso gerativo: uma das ideias aprovadas pela Manu (09/12), com a entrada que aceita,
 * o prompt que monta, os blocos que pode usar e a resposta estática para quando o modelo
 * não puder ser chamado.
 *
 * 🔴 `ler` é a única porta da entrada. Opção fechada é validada contra a lista; texto livre
 *    passa por `limparTexto`. O que sair daqui é o que vai para o prompt e para a chave do
 *    cache — nada do corpo bruto da requisição segue adiante.
 *
 * ⚠️ `versao` entra na chave do cache. Mudou o prompt de um jeito que muda a resposta?
 *    Suba a versão, senão o cache continua servindo a resposta do prompt velho por 30 dias.
 */
export type Recurso<E> = {
  id: string;
  versao: string;
  tipos: readonly TipoDeBloco[];
  maxBlocos: number;
  ler(bruto: unknown): E | null;
  prompt(entrada: E): { sistema: string; usuario: string };
  estatico(entrada: E): Resposta;
};
