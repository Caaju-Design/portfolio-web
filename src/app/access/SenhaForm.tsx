"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/Button";
import { useFocoAposAcao } from "@/lib/useFocoAposAcao";

const field =
  "w-full rounded-xl border border-border bg-surface-alt px-4 py-3 text-sm text-text " +
  "placeholder:text-subtle focus:border-inverted focus:outline-none";

/**
 * Case em modo `senha` (ADR-043). A senha vai só para o servidor, que confere contra o hash
 * do Sales e devolve um cookie HttpOnly. Nada aqui decide acesso: sem o cookie, a página do
 * case manda de volta para cá.
 */
export function SenhaForm({ caseSlug }: { caseSlug: string }) {
  const router = useRouter();
  const [estado, setEstado] = useState<"idle" | "enviando">("idle");
  const [erro, setErro] = useState("");
  const foco = useFocoAposAcao();

  async function enviar(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setEstado("enviando");
    setErro("");
    const data = new FormData(event.currentTarget);
    try {
      const r = await fetch("/api/access/senha", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          caseSlug,
          email: data.get("email"),
          senha: data.get("senha"),
          website: data.get("website"), // honeypot
        }),
      });
      if (r.ok) {
        router.replace(`/work/${caseSlug}/deep`);
        return;
      }
      const corpo = (await r.json().catch(() => ({}))) as { message?: string };
      setErro(corpo.message ?? "Something went wrong. Please try again.");
    } catch {
      setErro("Something went wrong. Please try again.");
    }
    foco.marcar();
    setEstado("idle");
  }

  return (
    <form onSubmit={enviar} className="space-y-4">
      <div>
        <label htmlFor="email" className="mb-2 block text-sm text-muted">
          Work email
        </label>
        <input id="email" name="email" type="email" required autoComplete="email"
          placeholder="you@company.com" className={field} />
      </div>
      <div>
        <label htmlFor="senha" className="mb-2 block text-sm text-muted">
          Password
        </label>
        <input id="senha" name="senha" type="password" required autoComplete="current-password"
          maxLength={200} aria-describedby={erro ? "senha-erro" : undefined} aria-invalid={erro ? true : undefined}
          className={field} />
      </div>

      {erro && (
        <p id="senha-erro" ref={foco.alvo} tabIndex={-1} role="alert" className="text-sm text-text">
          {erro}
        </p>
      )}

      {/* Honeypot — invisível para humanos, irresistível para bots. */}
      <div aria-hidden className="absolute left-[-9999px] h-0 w-0 overflow-hidden">
        <label htmlFor="website">Website</label>
        <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      <Button type="submit" size="lg" className="w-full" disabled={estado === "enviando"}>
        {estado === "enviando" ? "Checking…" : "Open the case"}
      </Button>

      <p className="text-xs leading-relaxed text-subtle">
        Your email is recorded with every view of confidential client material, as the NDAs I
        work under require. It is stored for 24 months and never shared.
      </p>
    </form>
  );
}
