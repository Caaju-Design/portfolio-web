"use client";

import { Campo } from "@caaju-design/caaju-ui-react";

import { BlocoGerativo } from "./BlocoGerativo";
import { campo } from "./campos";

/** Ideia 9 — FAQ gerativo (ADR-038). Responde a partir do FAQ da página; o resto vira call. */
export function FaqGerativo() {
  return (
    <BlocoGerativo
      recurso="faq"
      rotuloDoEnvio="Ask"
      entradaDe={(dados) => ({ pergunta: dados.get("pergunta") ?? "" })}
    >
      <Campo rotulo="Didn't see your question?" dica="Answered by an AI model from this page's facts. No personal details, please.">
        {(ligacoes) => (
          <input {...ligacoes} name="pergunta" minLength={5} maxLength={200} className={campo}
            placeholder="e.g. Can you work alongside our in-house designer?" />
        )}
      </Campo>
    </BlocoGerativo>
  );
}
