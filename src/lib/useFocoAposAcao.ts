"use client";

/**
 * Leva o foco para o próximo estado de um formulário que troca de tela sozinho.
 *
 * 🔴 O problema que resolve: o AccessForm e o BookingWidget DESMONTAM o `<form>` quando
 *    respondem ("Check your inbox", "You're booked", erro). O elemento focado some junto,
 *    o foco cai no `<body>` e o leitor de tela não fala nada — quem não enxerga a tela
 *    não sabe se mandou, se deu erro ou se travou. Modern Web Guidance, guias `forms` e
 *    `accessible-error-announcement`: anunciar o resultado e levar o foco até ele.
 *
 * Uso: chame `marcar()` no gesto da pessoa (submit, clique) e ponha `ref={alvo}` no
 * elemento que deve receber o foco no estado seguinte (título com `tabIndex={-1}` ou um
 * campo). Quando ele montar, ganha o foco, e o leitor de tela lê o que está nele.
 *
 * ⚠️ Só move o foco depois de `marcar()`. Estado que chega sozinho (o carregamento
 *    inicial dos horários, por exemplo) NÃO rouba o foco de quem está lendo a página.
 *
 * 💡 Por que foco e não `aria-live`: o painel novo aparece inteiro, e região viva que é
 *    MOSTRADA (em vez de alterada) não é anunciada de forma confiável. Foco funciona em
 *    todo leitor de tela, e quem usa teclado continua do lugar certo.
 */

import { useCallback, useRef } from "react";

export function useFocoAposAcao() {
  const pendente = useRef(false);

  const marcar = useCallback(() => {
    pendente.current = true;
  }, []);

  // Ref de callback com identidade estável: o React chama de novo cada vez que um
  // elemento novo monta com ele, que é exatamente a troca de estado que interessa.
  const alvo = useCallback((el: HTMLElement | null) => {
    if (!el || !pendente.current) return;
    pendente.current = false;
    el.focus();
  }, []);

  return { marcar, alvo };
}
