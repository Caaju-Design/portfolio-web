"use client";

/**
 * O menu do celular: o botão "::" dentro da pílula do Header abre um cartão com as páginas
 * empilhadas em pílulas. Referência: o menu mobile da afternow.co, no preto do PORTINARI.
 *
 * 🔴 Antes dele, abaixo do `md` o site NÃO TINHA menu. O `NavPill` é `hidden md:flex`, e
 *    quem chegava pelo LinkedIn no telefone via só a logo e o "Book a call".
 *
 * ⚠️ O cartão é `fixed`, mas mora dentro do `<header>` de propósito: assim o `onFocus` do
 *    `HeaderAutoHide` continua valendo e o header nunca some com o menu aberto.
 *
 * ⚠️ Fecha em três caminhos, e os três são necessários: Esc, toque fora do cartão e troca
 *    de rota. Sem o último, o Link do Next navega e o menu fica aberto por cima da página nova.
 *
 * 💡 As pílulas entram em cascata: `starting:` (o @starting-style) dá o ponto de partida
 *    quando o cartão sai do `hidden`, e o `transitionDelay` por índice escalona. Com
 *    movimento reduzido, o `motion-reduce` corta as transições e o cartão só aparece.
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

export function MobileMenu({
  items,
  extras,
}: {
  readonly items: readonly Item[];
  readonly extras: readonly Item[];
}) {
  const pathname = usePathname();
  const [aberto, setAberto] = useState(false);
  const id = useId();
  const botao = useRef<HTMLButtonElement>(null);
  const cartao = useRef<HTMLDivElement>(null);

  // Troca de rota fecha o menu: o "Link" navega sem desmontar o Header.
  useEffect(() => {
    setAberto(false);
  }, [pathname]);

  useEffect(() => {
    if (!aberto) return;

    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setAberto(false);
      botao.current?.focus();
    };
    const aoTocar = (e: PointerEvent) => {
      const alvo = e.target as Node;
      if (cartao.current?.contains(alvo) || botao.current?.contains(alvo)) return;
      setAberto(false);
    };

    // A página por baixo não rola enquanto o menu está aberto.
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", aoTeclar);
    document.addEventListener("pointerdown", aoTocar);
    cartao.current?.querySelector("a")?.focus({ preventScroll: true });

    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener("keydown", aoTeclar);
      document.removeEventListener("pointerdown", aoTocar);
    };
  }, [aberto]);

  return (
    <>
      <button
        ref={botao}
        type="button"
        aria-expanded={aberto}
        aria-controls={id}
        aria-label={aberto ? "Close menu" : "Open menu"}
        onClick={() => setAberto((a) => !a)}
        className="ml-auto flex size-9 items-center justify-center rounded-button text-on-inverted transition-colors hover:bg-on-inverted/10 md:hidden"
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
        hidden={!aberto}
        className="pointer-events-auto fixed inset-x-4 top-[4.25rem] max-h-[calc(100dvh-5.25rem)] overflow-y-auto rounded-(--radius-card) bg-inverted p-6 text-on-inverted shadow-2xl shadow-black/20 md:hidden"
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
        <div className="pt-6">
          <ul className="flex flex-wrap gap-x-5 gap-y-2">
            {extras.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="text-sm text-on-inverted-muted hover:text-on-inverted">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
          <Link
            href="/call"
            className="mt-6 flex h-12 w-full items-center justify-center rounded-button bg-primary text-sm font-medium text-on-primary transition-opacity hover:opacity-90"
          >
            Book a call
          </Link>
        </div>
      </div>
    </>
  );
}
