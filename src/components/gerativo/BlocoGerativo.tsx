"use client";

import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { Aviso, Botao, DialogoDeConfirmacao, Esqueleto } from "@caaju-design/caaju-ui-react";

import type { Bloco } from "@/lib/gerativo/catalogo";
import { CHAVE_DO_LEAD, CHAVE_DO_TERMO, TERMO_VERSAO, termo } from "@/lib/gerativo/termo";
import { Renderizador } from "./Renderizador";

/**
 * A casca de todo recurso gerativo (ADR-036): formulário → termo → pedido → blocos.
 *
 * 🔴 O termo vem ANTES do primeiro envio, sempre. Quem não aceitou não manda nada: o
 *    `fetch` só sai depois do clique em aceitar. O aceite fica no `localStorage` com a
 *    versão; versão nova pede de novo. O servidor confere a mesma versão (428 sem ela).
 *
 * ⚠️ O diálogo é o `DialogoDeConfirmacao` do caaju-ui: `<dialog>` nativo aberto com
 *    `showModal()`, que já dá foco preso, `Esc`, fundo inerte e volta de foco
 *    (Modern Web Guidance, guia `dialog`). Nada disso é refeito aqui.
 *
 * ⚠️ A região do resultado é `aria-live="polite"` com `aria-busy` enquanto carrega: o
 *    leitor de tela anuncia a resposta quando ela chega, uma vez, e não o esqueleto.
 */

type Estado =
  | { fase: "parado" }
  | { fase: "gerando" }
  | { fase: "pronto"; blocos: Bloco[]; origem: string; aviso?: string }
  | { fase: "erro"; mensagem: string };

/** O card já criado nesta aba (proposta-relâmpago), para a auditoria entrar no mesmo. */
function leadDaSessao(): string | undefined {
  try {
    return sessionStorage.getItem(CHAVE_DO_LEAD) ?? undefined;
  } catch {
    return undefined;
  }
}

function termoAceito(): boolean {
  try {
    return localStorage.getItem(CHAVE_DO_TERMO) === TERMO_VERSAO;
  } catch {
    return false;
  }
}

export function BlocoGerativo({
  recurso,
  rotuloDoEnvio,
  entradaDe,
  anexarLead = false,
  children,
}: {
  recurso: string;
  rotuloDoEnvio: string;
  /** Monta a `entrada` do pedido a partir do formulário. Só opções e texto curto. */
  entradaDe: (dados: FormData) => Record<string, unknown>;
  /** ADR-040: manda o `idExterno` do card desta aba, para o resultado entrar nele. */
  anexarLead?: boolean;
  children: ReactNode;
}) {
  const [estado, setEstado] = useState<Estado>({ fase: "parado" });
  const [termoAberto, setTermoAberto] = useState(false);
  const pendente = useRef<Record<string, unknown> | null>(null);

  async function enviar(entrada: Record<string, unknown>) {
    setEstado({ fase: "gerando" });
    try {
      const r = await fetch("/api/gerativo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recurso, termo: TERMO_VERSAO, entrada, ...(anexarLead ? { lead: leadDaSessao() } : {}) }),
      });
      if (r.status === 428) {
        // O termo mudou entre a página carregar e o envio: pede de novo.
        localStorage.removeItem(CHAVE_DO_TERMO);
        pendente.current = entrada;
        setEstado({ fase: "parado" });
        setTermoAberto(true);
        return;
      }
      if (!r.ok) throw new Error(String(r.status));
      const corpo = (await r.json()) as { blocos: Bloco[]; origem: string; aviso?: string; lead?: string };
      // ADR-037: o card do lead já existe no Sales do OS. O `/call` lê isto para oferecer
      // anexar o escopo à reunião. Aba fechou, sumiu — é sessionStorage de propósito.
      if (corpo.lead) {
        try {
          sessionStorage.setItem(CHAVE_DO_LEAD, corpo.lead);
        } catch {
          // Sem storage o card continua anônimo no Sales. Nada quebra.
        }
      }
      setEstado({ fase: "pronto", blocos: corpo.blocos, origem: corpo.origem, aviso: corpo.aviso });
    } catch {
      setEstado({ fase: "erro", mensagem: "Something went wrong on our side. Try again in a moment." });
    }
  }

  function aoEnviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const entrada = entradaDe(new FormData(e.currentTarget));
    if (termoAceito()) {
      void enviar(entrada);
      return;
    }
    pendente.current = entrada;
    setTermoAberto(true);
  }

  return (
    <div className="grid gap-10">
      <form onSubmit={aoEnviar} className="grid gap-6">
        {children}
        <div>
          <Botao type="submit" tom="destaque" disabled={estado.fase === "gerando"} aria-busy={estado.fase === "gerando" || undefined}>
            {estado.fase === "gerando" ? "Building…" : rotuloDoEnvio}
          </Botao>
        </div>
      </form>

      <div aria-live="polite" aria-busy={estado.fase === "gerando"}>
        {estado.fase === "gerando" && (
          <div className="grid gap-4">
            <Esqueleto forma="texto" largura="60%" rotulo="Building your answer" />
            <Esqueleto forma="bloco" altura="16rem" />
          </div>
        )}
        {estado.fase === "erro" && <Aviso tom="alerta">{estado.mensagem}</Aviso>}
        {estado.fase === "pronto" && (
          <div className="grid gap-6">
            {estado.aviso && <Aviso tom="informacao">{estado.aviso}</Aviso>}
            <Renderizador blocos={estado.blocos} />
            {estado.origem !== "estatico" && (
              <p className="text-xs text-muted">
                Written by an AI model from your answers. It can be wrong; a person from Caáju is one click away.
              </p>
            )}
          </div>
        )}
      </div>

      <DialogoDeConfirmacao
        aberto={termoAberto}
        titulo={termo.titulo}
        rotuloConfirmar={termo.aceitar}
        rotuloCancelar={termo.recusar}
        aoFechar={() => {
          pendente.current = null;
          setTermoAberto(false);
        }}
        aoConfirmar={() => {
          try {
            localStorage.setItem(CHAVE_DO_TERMO, TERMO_VERSAO);
          } catch {
            // Navegação privada sem storage: vale para este envio, e pede de novo no próximo.
          }
          setTermoAberto(false);
          const entrada = pendente.current;
          pendente.current = null;
          if (entrada) void enviar(entrada);
        }}
      >
        <div className="grid gap-3">
          {termo.paragrafos.map((p) => (
            <p key={p}>{p}</p>
          ))}
          <p>
            More in our{" "}
            <a href="/legal/privacy#generative" className="underline underline-offset-4">
              privacy policy
            </a>
            .
          </p>
        </div>
      </DialogoDeConfirmacao>
    </div>
  );
}
