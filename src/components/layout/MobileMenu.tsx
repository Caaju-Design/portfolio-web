"use client";

/**
 * O menu do celular: o botão "::" dentro da pílula do Header abre um cartão com as páginas
 * empilhadas em pílulas. Referência: o menu mobile da afternow.co, no preto do PORTINARI.
 *
 * 🔴 Antes dele, abaixo do `md` o site NÃO TINHA menu. O `NavPill` é `hidden md:flex`, e
 *    quem chegava pelo LinkedIn no telefone via só a logo e o "Book a call".
 *
 * 💡 É um POPOVER NATIVO (`popover="auto"` + `popoverTarget`), como manda o guia `navbar`
 *    do Modern Web Guidance. O navegador entrega de graça o que antes era código nosso:
 *    Esc fecha, toque fora fecha, o cartão sobe para a top layer e, ao fechar, o foco
 *    volta para o botão. Também saiu a trava de rolagem com `body.style.overflow`, que o
 *    guia proíbe; o `overscroll-contain` impede que rolar o cartão role a página.
 *
 * ⚠️ Popover é Baseline desde jan/2025 (iOS 18.3). Abaixo disso, o fallback é o mínimo
 *    que o CLAUDE.md permite: o botão alterna `data-aberto` e o CSS esconde o cartão
 *    fechado (`.menu-mobile` no globals.css). Sem Esc nem toque fora, mas funciona.
 *
 * ⚠️ O cartão mora dentro do `<header>` de propósito: a top layer muda onde ele é
 *    PINTADO, não onde está no DOM. O `onFocus` do `HeaderAutoHide` continua recebendo o
 *    foco de dentro dele, e o header nunca some com o menu aberto.
 *
 * ⚠️ Troca de rota ainda fecha na mão: o Link do Next navega sem desmontar o Header.
 *
 * 💡 As pílulas entram em cascata: `starting:` (o @starting-style) dá o ponto de partida
 *    quando o cartão abre, e o `transitionDelay` por índice escalona. Com movimento
 *    reduzido, o `motion-reduce` corta as transições e o cartão só aparece.
 */

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";

interface Item {
  readonly label: string;
  readonly href: string;
}

function estaAtivo(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Detecta na hora do clique (só no navegador), nunca no render: o SSR não tem `HTMLElement`. */
const temPopover = () => Object.hasOwn(HTMLElement.prototype, "popover");

export function MobileMenu({ items }: { readonly items: readonly Item[] }) {
  const pathname = usePathname();
  const [aberto, setAberto] = useState(false);
  const id = useId();
  const cartao = useRef<HTMLDivElement>(null);

  // Troca de rota fecha o menu: o "Link" navega sem desmontar o Header.
  useEffect(() => {
    const el = cartao.current;
    if (el && temPopover() && el.matches(":popover-open")) el.hidePopover();
    setAberto(false);
  }, [pathname]);

  return (
    <>
      <button
        type="button"
        popoverTarget={id}
        aria-expanded={aberto}
        aria-controls={id}
        aria-label={aberto ? "Close menu" : "Open menu"}
        // Com popover nativo quem abre é o `popoverTarget`; o clique só serve ao fallback.
        onClick={() => {
          if (!temPopover()) setAberto((a) => !a);
        }}
        className={cn(
          "ml-1 flex size-9 shrink-0 items-center justify-center rounded-button text-on-inverted transition-colors hover:bg-on-inverted/10 md:hidden",
          aberto && "bg-on-inverted/10",
        )}
      >
        {/* Os quatro pontos giram 45° ao abrir: o "::" vira um losango, e o rótulo diz o resto. */}
        <span
          aria-hidden="true"
          className={cn(
            "grid grid-cols-2 gap-[3px] transition-transform duration-[var(--duracao-transicao)] ease-[var(--curva-suave)] motion-reduce:transition-none",
            aberto && "rotate-45",
          )}
        >
          {[0, 1, 2, 3].map((p) => (
            <span key={p} className="size-[5px] rounded-full bg-current" />
          ))}
        </span>
      </button>

      <div
        ref={cartao}
        id={id}
        popover="auto"
        data-aberto={aberto || undefined}
        onToggle={(e) => {
          const abriu = e.newState === "open";
          setAberto(abriu);
          // Popover não move o foco sozinho, e o autoFocus do React só vale na montagem.
          if (abriu) cartao.current?.querySelector("a")?.focus({ preventScroll: true });
        }}
        // `m-0 h-auto border-0 bottom-auto` desfazem o estilo padrão de [popover] (centro
        // da tela, borda, inset 0) para o cartão ficar onde sempre ficou.
        className="menu-mobile pointer-events-auto fixed inset-x-4 top-[4.25rem] bottom-auto m-0 h-auto max-h-[calc(100dvh-5.25rem)] w-auto overflow-y-auto overscroll-contain rounded-(--radius-card) border-0 bg-inverted p-6 text-on-inverted shadow-2xl shadow-black/20 md:hidden"
      >
        <nav aria-label="Main">
          <ul className="flex flex-col items-start gap-2">
            {items.map((item, i) => {
              const ativo = estaAtivo(pathname, item.href);
              return (
                <li
                  key={item.href}
                  className="transition-[transform,opacity] duration-[var(--duracao-transicao)] ease-[var(--curva-suave)] starting:translate-y-2 starting:opacity-0 motion-reduce:transition-none"
                  style={{ transitionDelay: `${i * 40}ms` }}
                >
                  <Link
                    href={item.href}
                    aria-current={ativo ? "page" : undefined}
                    className={cn(
                      "inline-flex h-11 items-center rounded-button px-5 font-mono text-sm uppercase tracking-[0.08em] transition-colors",
                      ativo
                        ? "bg-primary text-on-primary"
                        : "bg-on-inverted/10 text-on-inverted hover:bg-on-inverted/20",
                    )}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Divisória como fundo, não borda: o `* { border-color }` do globals.css não tem
            camada e vence todo utilitário de cor de borda (pendência 33). */}
        <div aria-hidden="true" className="mt-8 h-px bg-on-inverted/15" />

        <Link
          href="/call"
          className="mt-6 flex h-12 w-full items-center justify-center rounded-button bg-primary text-sm font-medium text-on-primary transition-opacity hover:opacity-90"
        >
          Book a call
        </Link>
      </div>
    </>
  );
}
