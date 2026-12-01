import { existsSync } from "node:fs";
import type { NextConfig } from "next";

import { legacyDisciplineRedirects } from "./src/content/disciplines";

/**
 * O Prism Film da Originkit é licenciado e NÃO vai para o espelho público (ADR-032): o
 * `vitrine.yml` apaga `src/vendor/originkit/` do histórico antes de publicar. Aqui o alias
 * escolhe o arquivo que existe — a Originkit no repositório privado, o filme próprio da Caáju
 * no espelho. O `tsconfig.json` faz a mesma escolha para o `tsc`, pela ordem do `paths` (com curinga:
 * o Next recusa `paths` de alvo duplo sem `*`).
 */
const originkit = existsSync(`${import.meta.dirname}/src/vendor/originkit/prism-film.tsx`)
  ? "./src/vendor/originkit/prism-film.tsx"
  : "./src/components/lab/reserva-originkit/prism-film.tsx";

/**
 * CSP em duas camadas — ADR-035 (Modern Web Guidance, guia `security`).
 *
 * 1. ENFORÇADA, só com diretivas que não quebram nada: o site não usa <object>, <base>,
 *    iframe de terceiros nos embutindo, nem <form action> externo (os formulários mandam
 *    por fetch). Fecha injeção de <base>, plugin e clickjacking sem risco.
 *
 * 2. REPORT-ONLY, a política completa: o navegador NÃO bloqueia nada, só avisa no console
 *    o que ficaria de fora. É o mapa para a fase 2 (nonce + 'strict-dynamic' no lugar do
 *    'unsafe-inline' de script), que muda a renderização estática e por isso é decisão à
 *    parte — ver o ADR-035 e a pendência 34.
 *
 * ⚠️ Mexeu em domínio de terceiro (Firebase, Google, imagem remota)? Atualize a lista do
 *    Report-Only junto, senão a fase 2 nasce quebrando o que funciona hoje.
 */
const cspEnforcada = [
  "object-src 'none'",
  "base-uri 'none'",
  "frame-ancestors 'none'",
  "form-action 'self'",
].join("; ");

const cspRelatorio = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://apis.google.com https://www.gstatic.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://storage.googleapis.com https://*.googleusercontent.com",
  "font-src 'self'",
  "connect-src 'self' https://*.googleapis.com https://*.firebaseio.com",
  "frame-src https://*.firebaseapp.com https://accounts.google.com",
  "worker-src 'self' blob:",
  cspEnforcada,
].join("; ");

/** Headers de segurança globais — ver security-architecture.md §10 */
const securityHeaders = [
  { key: "Content-Security-Policy", value: cspEnforcada },
  { key: "Content-Security-Policy-Report-Only", value: cspRelatorio },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), browsing-topics=()",
  },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  /**
   * Trava a raiz do file tracing neste diretório.
   * Sem isso o Next sobe a árvore procurando lockfile e pode eleger
   * o home do usuário como raiz do workspace — build lento e trace errado.
   */
  outputFileTracingRoot: import.meta.dirname,
  /** firebase-admin usa binários e APIs de Node — não deve ser empacotado. */
  serverExternalPackages: ["firebase-admin"],
  /**
   * O design system da Caáju entrega FONTE, não build: `.tsx` com CSS Modules.
   * Sem esta linha o Next trata o pacote como JavaScript já compilado, e o erro
   * aparece como sintaxe inválida DENTRO de um arquivo do pacote — longe da
   * causa, que é este arquivo aqui. O README do caaju-ui marca como o erro mais
   * provável justamente porque o sintoma não aponta para ele.
   */
  transpilePackages: ["@caaju-design/caaju-ui-react"],
  turbopack: {
    resolveAlias: { "@originkit/prism-film": originkit },
  },
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [{ protocol: "https", hostname: "storage.googleapis.com" }],
  },
  /**
   * As cinco disciplinas viraram três frentes (ADR-034). Link antigo, compartilhado ou
   * indexado, cai na frente que absorveu a disciplina em vez de dar 404.
   */
  async redirects() {
    return Object.entries(legacyDisciplineRedirects).map(([de, para]) => ({
      source: `/services/${de}`,
      destination: `/services/${para}`,
      permanent: true,
    }));
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // Rotas restritas nunca são indexadas nem cacheadas
      {
        source: "/work/:slug/deep",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, noarchive, nosnippet, noimageindex" },
          { key: "Cache-Control", value: "private, no-store, max-age=0" },
          { key: "Referrer-Policy", value: "no-referrer" },
        ],
      },
      {
        source: "/client/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
          { key: "Cache-Control", value: "private, no-store, max-age=0" },
        ],
      },
    ];
  },
};

export default nextConfig;
