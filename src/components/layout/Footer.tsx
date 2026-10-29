import Link from "next/link";
import { ClientsMarquee } from "@/components/layout/ClientsMarquee";
import { Container } from "@/components/ui/Container";
import { footerNav, nav, site } from "@/lib/site";

export function Footer() {
  /**
   * 🔴 Rodape INVERTIDO. `bg-surface` era branco a 40% sobre cinza claro:
   *    no tema claro isso nao e superficie, e nada. O bloco escuro fecha a
   *    pagina com o contraste das referencias, e sai de
   *    `--cor-superficie-invertida` — token do sistema, nao cor nova.
   *
   * ⚠️ TODO texto aqui dentro usa o par invertido. `--color-muted` foi medido
   *    contra o fundo claro e mede 3,49:1 sobre este bloco: reprova. O
   *    `--color-on-inverted-muted` mede 7,02:1.
   *
   * 💡 O EFEITO DE CHEGADA (referência: afternow.co). O rodapé é `sticky bottom-0` e fica
   *    numa camada ABAIXO do `<main>`, que é uma folha com fundo e quinas arredondadas. No
   *    fim da página a folha sobe e descobre o rodapé parado, como uma cortina, e a marca
   *    gigante da Caáju é a última coisa que aparece.
   *
   * ⚠️ Funciona mesmo com rodapé mais alto que a tela (celular): o sticky só empurra o
   *    rodapé para cima enquanto ele não chegou na posição natural, e no fim da rolagem
   *    ele está inteiro à vista. Nenhum JS, nenhuma medição de altura.
   *
   * 🔴 O `overflow-hidden` não é enfeite: sem ele a perna do "j" da marca vaza do rodapé,
   *    entra na altura rolável do documento e sobra uma faixa clara embaixo de tudo.
   */
  return (
    <footer className="sticky bottom-0 z-0 -mt-(--radius-card) overflow-hidden bg-inverted pt-(--radius-card) text-on-inverted">
      <ClientsMarquee />
      {/* Divisória como fundo, não borda: ver pendência 33. */}
      <div aria-hidden="true" className="h-px bg-on-inverted/15" />
      <Container>
        <div className="grid gap-12 py-16 md:grid-cols-[2fr_1fr_1fr]">
          <div className="max-w-sm">
            <p className="font-display text-lg font-semibold">{site.name}</p>
            <p className="mt-3 text-sm text-on-inverted-muted text-pretty">{site.role}</p>
            <p className="mt-4 text-sm text-on-inverted-muted">
              {site.location.city}, {site.location.country} ({site.location.timezone})
              <br />
              {site.overlap}
            </p>
          </div>

          <nav aria-label="Footer primary" className="flex flex-col gap-3">
            <p className="text-xs uppercase tracking-[0.16em] text-on-inverted-muted">Explore</p>
            {nav.map((i) => (
              <Link key={i.href} href={i.href} className="text-sm text-on-inverted-muted hover:text-on-inverted">
                {i.label}
              </Link>
            ))}
          </nav>

          <nav aria-label="Footer secondary" className="flex flex-col gap-3">
            <p className="text-xs uppercase tracking-[0.16em] text-on-inverted-muted">More</p>
            {footerNav.map((i) => (
              <Link key={i.href} href={i.href} className="text-sm text-on-inverted-muted hover:text-on-inverted">
                {i.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="flex flex-col gap-3 border-t border-white/15 py-8 text-xs text-on-inverted-muted sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} {site.legalEntity}. All rights reserved.
          </p>
          <p>Invoicing in USD · MSA + SOW · NDA on request</p>
        </div>

        {/* A marca gigante que fecha a página.
            ⚠️ Texto, não a imagem da logo: o único arquivo da marca no repo é um webp de
               234px, que borra a esta escala. Troca pelo SVG da logo quando ele existir. */}
        <p
          aria-hidden="true"
          className="select-none pb-4 text-center font-display text-[min(24vw,16rem)] font-semibold leading-none tracking-tighter text-on-inverted"
        >
          Caáju
        </p>
      </Container>
    </footer>
  );
}
