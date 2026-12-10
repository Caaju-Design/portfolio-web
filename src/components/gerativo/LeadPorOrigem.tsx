"use client";

import { useEffect, useState } from "react";

import { LINHAS } from "@/lib/gerativo/linhas-do-hero";
import { ORIGENS, origemDe, type Origem } from "@/lib/gerativo/origem";
import { CHAVE_DO_TERMO, TERMO_VERSAO } from "@/lib/gerativo/termo";

/**
 * Ideia 11 — o parágrafo do hero pela origem (ADR-039).
 *
 * - Sem JS ou robô: a linha `direto`, que é o texto de sempre.
 * - Com JS: a linha escrita à mão da origem do visitante. Nada sai do navegador.
 * - Com o termo já aceito (em outro bloco gerativo): pede a versão gerada da MESMA origem.
 *   Seis chaves de cache no site inteiro, uma vez por sessão.
 *
 * ⚠️ Todas as linhas ficam empilhadas na mesma célula do grid, invisíveis menos a ativa:
 *    a altura do parágrafo é a da maior delas desde o HTML, então trocar não empurra os
 *    botões (CLS). A gerada é limitada a caber nesse espaço (`MAX_LINHA`).
 */
const CHAVE_DA_SESSAO = "caaju:gerativo:hero";

export function LeadPorOrigem({ className }: { className?: string }) {
  const [origem, setOrigem] = useState<Origem>("direto");
  const [gerado, setGerado] = useState<string | null>(null);

  useEffect(() => {
    if (navigator.webdriver) return;
    const o = origemDe(document.referrer, location.search, location.hostname);
    setOrigem(o);
    if (o === "direto") return;

    let aceito = false;
    try {
      aceito = localStorage.getItem(CHAVE_DO_TERMO) === TERMO_VERSAO;
      const guardado = sessionStorage.getItem(CHAVE_DA_SESSAO);
      if (guardado) {
        const { o: go, t } = JSON.parse(guardado) as { o: string; t: string };
        if (go === o && typeof t === "string") return setGerado(t);
      }
    } catch {
      return;
    }
    if (!aceito) return;

    const controle = new AbortController();
    fetch("/api/gerativo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ recurso: "hero", termo: TERMO_VERSAO, entrada: { origem: o } }),
      signal: controle.signal,
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((corpo) => {
        const bloco = corpo?.blocos?.[0];
        if (corpo?.origem === "estatico" || bloco?.tipo !== "texto" || typeof bloco.texto !== "string") return;
        setGerado(bloco.texto);
        try {
          sessionStorage.setItem(CHAVE_DA_SESSAO, JSON.stringify({ o, t: bloco.texto }));
        } catch {}
      })
      .catch(() => {});
    return () => controle.abort();
  }, []);

  const linhas: { id: string; texto: string }[] = [
    ...ORIGENS.map((o) => ({ id: o, texto: LINHAS[o] })),
    ...(gerado ? [{ id: "gerado", texto: gerado }] : []),
  ];
  const ativa = gerado ? "gerado" : origem;

  return (
    <div className={`grid ${className ?? ""}`}>
      {linhas.map((l) => (
        <p
          key={l.id}
          aria-hidden={l.id === ativa ? undefined : true}
          className={`[grid-area:1/1] text-pretty ${l.id === ativa ? "" : "invisible"}`}
        >
          {l.texto}
        </p>
      ))}
    </div>
  );
}
