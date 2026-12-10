/**
 * O termo que o visitante aceita ANTES de qualquer recurso gerativo (ADR-036).
 *
 * Vale nos dois lados: o cliente mostra o texto e guarda a versão aceita; o servidor recusa
 * pedido que não traga a versão vigente. Mudou o texto de um jeito que muda o que a pessoa
 * aceitou? Suba `TERMO_VERSAO`: quem aceitou a anterior vê o termo de novo.
 *
 * ⚠️ O texto é a promessa que a gente faz. Se o código passar a mandar outra coisa para o
 *    modelo (dado de contato, URL, arquivo), o termo muda ANTES, no mesmo PR.
 */
export const TERMO_VERSAO = "2026-12-10b";

export const CHAVE_DO_TERMO = "caaju:gerativo:termo";

/** O `idExterno` do card criado no Sales do OS pela proposta-relâmpago (ADR-037). */
export const CHAVE_DO_LEAD = "caaju:lead";

export const termo = {
  titulo: "Before we generate anything",
  paragrafos: [
    "This part of the site uses a third-party AI model to build a section just for you. What you type here is sent to OpenRouter, which routes it to a free model from another provider.",
    "Free models may store and use what you send to train future models. So please don't type names, emails, phone numbers, company secrets or anything personal. We strip obvious contact details before sending, but you're the best filter.",
    "We keep only an anonymous copy of the generated answer for up to 30 days, so the same question doesn't cost twice. Nothing here is tied to your name or email.",
    "If you ask for a quick scope, your answers (never your contact details) and the scope are saved as an anonymous note for our team, so the conversation can start from there. If you then book a call, you can choose to attach it to your booking.",
    "If you ask for a quick audit, our server reads the public page at the address you give (without the part after the ?), sends a text summary of it to the model, and saves the address and the audit in that same anonymous note.",
    "The answer is a starting point written by a machine, not a proposal from us. If something matters, talk to a person.",
  ],
  aceitar: "I understand, let's go",
  recusar: "Not now",
} as const;
