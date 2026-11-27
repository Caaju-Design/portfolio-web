"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

/**
 * Conta a página vista, sem cookie e sem guardar nada no navegador (ADR-033 do site ·
 * ADR-0087 do OS). Manda só o caminho, o HOST de quem indicou e se a URL tem `utm_*`.
 *
 * ⛔ Não mandar `document.referrer` inteiro: a URL de quem indicou pode carregar busca,
 *    e-mail ou token na query. O host basta para dizer a origem.
 *
 * Na primeira página o referer é o de verdade; nas navegações seguintes dentro do site o
 * Next não recarrega o documento e o `document.referrer` continua sendo o da chegada, então
 * a partir da segunda página quem indicou é o próprio site.
 */
export function Contador() {
  const caminho = usePathname();
  const primeira = useRef(true);

  useEffect(() => {
    try {
      let referer: string | null = null;
      if (primeira.current && document.referrer) referer = new URL(document.referrer).hostname;
      if (!primeira.current) referer = location.hostname;
      primeira.current = false;

      const busca = new URLSearchParams(location.search);
      const corpo = JSON.stringify({
        p: caminho,
        r: referer,
        u: busca.has("utm_source") || busca.has("utm_medium") || busca.has("utm_campaign"),
        w: navigator.webdriver === true,
      });
      if (!navigator.sendBeacon?.("/api/trafego", corpo)) {
        void fetch("/api/trafego", { method: "POST", body: corpo, keepalive: true }).catch(() => {});
      }
    } catch {
      // Contar nunca quebra a página.
    }
  }, [caminho]);

  return null;
}
