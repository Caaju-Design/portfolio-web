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

/** Headers de segurança globais — ver security-architecture.md §10 */
const securityHeaders = [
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
