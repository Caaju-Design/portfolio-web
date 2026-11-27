import type { MetadataRoute } from "next";
import { rotasPublicas } from "@/lib/rotas-publicas";
import { site } from "@/lib/site";

/** As rotas moram em `lib/rotas-publicas.ts`, que a contagem de tráfego também lê. */
export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return rotasPublicas.map((r) => ({
    url: `${site.url}${r.path}`,
    lastModified: now,
    changeFrequency: "monthly" as const,
    priority: r.priority,
  }));
}
