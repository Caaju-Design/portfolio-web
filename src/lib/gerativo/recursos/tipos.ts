import type { Briefing } from "@/lib/leads/sales-os";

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
  /**
   * Só nos recursos que viram card no Sales do OS (ideia 3, e a 7 depois). Devolve o
   * briefing que vai para o card — as mesmas opções e o mesmo texto já limpo que foram
   * para o modelo, nada além. Ausente = o recurso não cria lead.
   */
  briefing?(entrada: E): Briefing;
};
