import { Button } from "@/components/ui/Button";
import { Section } from "@/components/ui/Section";

/**
 * Case em modo `aprovacao` (ADR-043): a pessoa já provou o e-mail, e o pedido está na mão da
 * Manu no Sales. Não mostra nada do case além do que /work já mostra.
 */
export function AcessoEmEspera({ tipo }: { tipo: "aguardando" | "negado" }) {
  return (
    <Section spacing="loose">
      <div className="mx-auto max-w-lg text-center">
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-primary-text">
          Confidential material
        </p>
        {tipo === "aguardando" ? (
          <>
            <h1 className="mt-4 text-h2 text-balance">Your request is with us</h1>
            <p className="mt-5 text-muted text-pretty">
              This case is under a client NDA, so every request is reviewed by hand. You&apos;ll
              get access as soon as it&apos;s approved. Come back to this page with the same
              email, no new link needed.
            </p>
          </>
        ) : (
          <>
            <h1 className="mt-4 text-h2 text-balance">We can&apos;t open this one for you</h1>
            <p className="mt-5 text-muted text-pretty">
              This case is restricted by the client&apos;s agreement. We&apos;re happy to walk
              you through similar work on a call.
            </p>
          </>
        )}
        <Button href="/call" className="mt-8">
          Book a call
        </Button>
      </div>
    </Section>
  );
}
