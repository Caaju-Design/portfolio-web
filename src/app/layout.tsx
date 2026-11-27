import type { Metadata } from "next";
import { Sora } from "next/font/google";
import { Header } from "@/components/layout/Header";
import { Intro } from "@/components/layout/Intro";
import { ArrivalBands } from "@/components/layout/ArrivalBands";
import { Footer } from "@/components/layout/Footer";
import { Contador } from "@/components/layout/Contador";
import { site } from "@/lib/site";
/**
 * 🔴 A ORDEM DOS DOIS IMPORTS IMPORTA, e o sintoma de invertê-los é mudo.
 *
 * O tokens.css do Design System declara as `--cor-*` no `:root`. O
 * globals.css TRADUZ essas variáveis para os nomes do Tailwind. Sem o
 * primeiro, todo `var(--cor-…)` do segundo fica sem valor e a página
 * renderiza sem cor nenhuma — sem erro no console, sem aviso no build.
 */
import "@caaju-design/caaju-ui-react/tokens.css";
import "./globals.css";

/**
 * ⚠️ O NOME `--fonte-sora` É CONTRATO com o Design System, não escolha.
 *
 * O `plataforma.tokens.json` do PORTINARI declara
 * `--fonte-interface: var(--fonte-sora), Sora, system-ui, …`. Esta linha
 * é o outro lado: o next/font baixa a Sora no build, hospeda no nosso
 * domínio e preenche a variável.
 *
 * ⛔ Renomear de um lado só NÃO QUEBRA O BUILD. O CSS cai para o `Sora`
 *    literal — que não existe como família instalada, porque o next/font
 *    hospeda sob nome gerado — e daí para `system-ui`. O site inteiro
 *    muda de fonte em silêncio. O README do caaju-ui avisa dos dois lados.
 *
 * A Inter saiu: o sistema usa Sora nos seis tokens de texto, e manter uma
 * segunda família seria a primeira divergência.
 */
const sora = Sora({ subsets: ["latin"], variable: "--fonte-sora", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: site.title, template: `%s — ${site.name}` },
  description: site.description,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: site.url,
    siteName: site.name,
    title: site.title,
    description: site.description,
  },
  twitter: { card: "summary_large_image", title: site.title, description: site.description },
  robots: { index: true, follow: true },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: site.name,
  jobTitle: site.role,
  email: site.email,
  url: site.url,
  address: {
    "@type": "PostalAddress",
    addressLocality: site.location.city,
    addressCountry: site.location.country,
  },
  sameAs: [site.social.linkedin],
  worksFor: { "@type": "Organization", name: site.legalEntity },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // `suppressHydrationWarning`: o script abaixo pode marcar `data-intro` antes do React.
    <html lang={site.locale} data-tema="lima" className={sora.variable} suppressHydrationWarning>
      <head>
        {/* Abertura uma vez por sessão (ver Intro). Roda antes da primeira pintura; o
            try/catch cobre aba anônima e storage bloqueado, onde a abertura só toca sempre. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(sessionStorage.getItem("caaju-intro"))document.documentElement.dataset.intro="visto";else sessionStorage.setItem("caaju-intro","1")}catch(e){}`,
          }}
        />
      </head>
      <body className="min-h-dvh antialiased">
        <Intro />
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-100 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-on-primary"
        >
          Skip to content
        </a>
        <Header />
        {/* A página é uma folha por cima do rodapé: ao chegar no fim, ela sobe e o revela
            (ver Footer). Por isso o fundo explícito, a camada acima e as quinas de baixo. */}
        <main
          id="main"
          className="relative z-10 rounded-b-(--radius-card) bg-bg shadow-2xl shadow-black/10"
        >
          {children}
        </main>
        <ArrivalBands />
        <Footer />
        <Contador />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </body>
    </html>
  );
}
