/** Setores do case por setor (ideia 5, ADR-039). Separado para o navegador não levar o prompt. */
export const SETORES = [
  "fintech",
  "banking",
  "retail",
  "healthcare",
  "education",
  "logistics",
  "saas",
  "public-sector",
  "industry",
  "media",
] as const;
export type Setor = (typeof SETORES)[number];

export const ROTULO_DO_SETOR: Readonly<Record<Setor, string>> = {
  fintech: "Fintech",
  banking: "Banking",
  retail: "Retail",
  healthcare: "Healthcare",
  education: "Education",
  logistics: "Logistics",
  saas: "B2B SaaS",
  "public-sector": "Public sector",
  industry: "Industry",
  media: "Media",
};
