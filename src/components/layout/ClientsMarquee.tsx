import { clients } from "@/content/clients";

/**
 * Os clientes rodando sem parar no topo do rodapé, em todas as páginas. Referência: a faixa
 * da página de contato da afternow.co.
 *
 * ⚠️ Só CSS, nenhum JS: a trilha leva a lista DUAS vezes e anda -50%. Quando a segunda cópia
 *    chega onde a primeira começou, o loop recomeça sem emenda visível. Por isso o espaço
 *    entre nomes é `pr-*` em cada item, não `gap`: com `gap` faltaria o vão depois do último
 *    nome e a emenda pularia.
 *
 * 🔴 A segunda cópia é `aria-hidden`: leitor de tela lê a lista uma vez só.
 *
 * 💡 Para no hover, para quem quer ler. Com movimento reduzido a faixa fica parada (a
 *    regra global do globals.css zera a animação).
 */
export function ClientsMarquee() {
  const lista = (oculta: boolean) => (
    <ul aria-hidden={oculta || undefined} className="flex shrink-0">
      {clients.map((c) => (
        <li
          key={c}
          className="whitespace-nowrap pr-12 font-display text-2xl font-medium text-on-inverted-muted md:pr-20 md:text-3xl"
        >
          {c}
        </li>
      ))}
    </ul>
  );

  return (
    <section aria-label="Clients" className="py-10">
      <p className="mb-6 text-center font-mono text-[0.65rem] uppercase tracking-[0.2em] text-on-inverted-muted">
        Product work delivered for
      </p>
      <div className="marquee-fade overflow-hidden">
        <div className="flex w-max motion-safe:animate-marquee hover:[animation-play-state:paused]">
          {lista(false)}
          {lista(true)}
        </div>
      </div>
    </section>
  );
}
