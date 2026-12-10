import type { Metadata } from "next";
import { Section } from "@/components/ui/Section";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy",
  description: "How personal data is collected, used and deleted on caaju.com.br.",
  alternates: { canonical: "/legal/privacy" },
};

/**
 * ⚠️ RASCUNHO — precisa de revisão jurídica antes do lançamento.
 * Descreve o comportamento real implementado no código. Não copiar modelo
 * genérico: política que não corresponde ao sistema é pior que nenhuma.
 */
const POLICY_VERSION = "2026-12";

const sections: { title: string; id?: string; body: string[] }[] = [
  {
    title: "What I collect, and only when you give it",
    body: [
      "When you request access to a restricted case study, I collect your email address and, if you provide them, your company and role.",
      "When you book a call, I collect your name, email, company and whatever you write in the notes field.",
      "In both cases I also record the time, your IP address, browser user agent and the timezone your browser reports.",
      "I do not use advertising cookies, tracking pixels or analytics that follow you across other websites.",
    ],
  },
  {
    title: "Why",
    body: [
      "To grant and manage your access to material shared under NDA with my clients.",
      "To keep an access log, which is what those NDAs require of me. If a client asks who has viewed their material, I have to be able to answer.",
      "To schedule and hold the call you booked.",
      "To follow up about working together, if that's clearly what the contact was about.",
      "Legal basis: legitimate interest for the access log and for follow-up, and performance of a contract for scheduling. Where consent is required, it is asked for at the point of collection.",
    ],
  },
  {
    title: "How long I keep it",
    body: [
      "Lead and access records are deleted automatically 24 months after the first contact. This is enforced by an automatic retention policy on the database, not by someone remembering to do it.",
      "Calendar events remain in my Google Calendar under Google's own retention.",
    ],
  },
  {
    title: "Who else sees it",
    body: [
      "Google Cloud and Firebase host the data (United States region) and Vercel serves the site.",
      "Google Calendar receives your booking details so the invitation can be sent.",
      "A private automation service receives access notifications so I know when to follow up.",
      "Caáju's internal sales system receives the quick-scope leads described above, and your booking details when you choose to attach them.",
      "I do not sell personal data, and I do not share it for anyone else's marketing.",
    ],
  },
  {
    // ADR-036. Tem que bater com o termo de `lib/gerativo/termo.ts`: mudou um, muda o outro.
    title: "The AI-generated sections",
    id: "generative",
    body: [
      "Some sections of the site can be generated for you by an AI model. They only run after you read and accept a short notice, and nothing is sent before that.",
      "What you choose and type there is sent to OpenRouter, which routes it to a free model run by another provider. Free models may store your input and use it to train future models, so please don't type personal or confidential information. Obvious contact details (emails, phone numbers, ID numbers, links) are removed before sending.",
      "The generated answer is cached anonymously for up to 30 days in a database kept separate from the one that holds leads and access records, so the same question isn't paid for twice. To limit abuse, a one-way hash of your IP address and browser, with a salt that changes daily, is kept for two days.",
      "When you ask for a quick scope, your answers and the generated scope (never your contact details) are saved as an anonymous lead in Caáju's internal sales system, in a database kept separate from everything else. If you then book a call and leave the attach option on, your name, email, company and the meeting time are added to that same lead.",
      "When you ask for a quick audit of a website, our server reads that public page once (only https, never private addresses, without the query string), sends a text summary of it to the model, and saves the address and the audit in the same anonymous lead. If our sales system is briefly unavailable, the anonymous lead (never contact details) waits in the separate generative database for up to 3 days to be resent.",
      "Apart from that, none of this is linked to your name or email. Legal basis: your consent, which you can withdraw by clearing this site's data in your browser or by writing to us.",
    ],
  },
  {
    title: "Your rights",
    body: [
      "Under the GDPR and Brazil's LGPD you can ask for a copy of your data, ask for it to be corrected, ask for it to be deleted, or object to my processing of it.",
      `Write to ${site.email} and I'll action it. No form, no ticket queue.`,
    ],
  },
  {
    title: "Security",
    body: [
      "Restricted case material is never sent to a browser without a valid session. The database denies all direct client access; every read happens server-side.",
      "Access links are tied to a single email address and expire. There is no shared password.",
      "Access to restricted material is logged with the email, time and user agent.",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <Section spacing="loose">
      <div className="max-w-2xl">
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-primary-text">
          Version {POLICY_VERSION}
        </p>
        <h1 className="mt-4 text-h1">Privacy</h1>
        <p className="mt-6 text-lead text-muted text-pretty">
          Short version: I collect the minimum needed to give you access to client material
          and to talk to you, I log it because my clients&apos; NDAs require it, I delete it
          after 24 months, and I don&apos;t sell any of it.
        </p>

        <div className="mt-16 space-y-12">
          {sections.map((section) => (
            <section key={section.title} id={section.id}>
              <h2 className="text-h3">{section.title}</h2>
              <div className="mt-4 space-y-3">
                {section.body.map((p) => (
                  <p key={p} className="leading-relaxed text-muted text-pretty">
                    {p}
                  </p>
                ))}
              </div>
            </section>
          ))}
        </div>

        <p className="mt-16 border-t border-border pt-8 text-sm text-subtle">
          Data controller: {site.legalEntity}, {site.location.city}, {site.location.country}.
          Contact: {site.email}.
        </p>
      </div>
    </Section>
  );
}
