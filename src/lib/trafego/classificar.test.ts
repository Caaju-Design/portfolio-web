import { test } from "node:test";
import assert from "node:assert/strict";

import { diaDe, ehRobo, hostValido, origemDe, ORIGENS, paginaDe } from "./classificar.ts";

const CHROME =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const SAFARI_IOS =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1";

test("gente: navegadores comuns não são robô", () => {
  for (const ua of [CHROME, SAFARI_IOS]) assert.equal(ehRobo(ua, false), false, ua);
});

test("robô: se declara no user-agent, roda automação ou não manda user-agent", () => {
  const robos = [
    "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
    "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; GPTBot/1.2; +https://openai.com/gptbot)",
    "Mozilla/5.0 (compatible; ClaudeBot/1.0; +claudebot@anthropic.com)",
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/131.0.0.0 Safari/537.36",
    "curl/8.5.0",
    "python-requests/2.32.3",
    "facebookexternalhit/1.1",
  ];
  assert.ok(robos.length > 0);
  for (const ua of robos) assert.equal(ehRobo(ua, false), true, ua);
  assert.equal(ehRobo(CHROME, true), true, "navigator.webdriver denuncia automação");
  assert.equal(ehRobo(null, false), true);
  assert.equal(ehRobo("", false), true);
});

test("host: só nome de host válido passa, e o www some", () => {
  assert.equal(hostValido("www.Google.com"), "google.com");
  assert.equal(hostValido("https://google.com/x"), null);
  assert.equal(hostValido("a".repeat(254)), null);
  assert.equal(hostValido(42), null);
});

test("origem: cada braço da união tem um caso", () => {
  const casos: [string | null, boolean, string][] = [
    ["caaju.com.br", false, "interno"],
    ["google.com.br", false, "organico"],
    ["bing.com", false, "organico"],
    ["gemini.google.com", false, "ia"],
    ["chatgpt.com", false, "ia"],
    ["linkedin.com", false, "social"],
    ["lnkd.in", false, "social"],
    ["linkedin.com", true, "campanha"],
    [null, false, "direto"],
    [null, true, "campanha"],
    ["blog.qualquer.dev", false, "indicacao"],
  ];
  const vistas = new Set<string>();
  for (const [referer, temUtm, esperado] of casos) {
    const origem = origemDe({ referer, hostDoSite: "caaju.com.br", temUtm });
    assert.equal(origem, esperado, `${referer} utm=${temUtm}`);
    vistas.add(origem);
  }
  // Canário: se alguém acrescentar uma origem à união sem caso aqui, este teste cai.
  assert.deepEqual([...vistas].sort(), [...ORIGENS].sort());
});

test("origem: domínio parecido com buscador não vira orgânico", () => {
  assert.equal(origemDe({ referer: "notgoogle.com", hostDoSite: "caaju.com.br", temUtm: false }), "indicacao");
  assert.equal(origemDe({ referer: "evilcaaju.com.br", hostDoSite: "caaju.com.br", temUtm: false }), "indicacao");
});

const conhecidas = {
  fixas: new Set(["/", "/work", "/services"]),
  cases: new Set(["carrefour"]),
  servicos: new Set(["discovery"]),
};

test("página: só rota conhecida vira chave", () => {
  assert.equal(paginaDe("/", conhecidas), "/");
  assert.equal(paginaDe("/work/", conhecidas), "/work");
  assert.equal(paginaDe("/work?utm_source=x", conhecidas), "/work");
  assert.equal(paginaDe("/work/carrefour", conhecidas), "/work/carrefour");
  assert.equal(paginaDe("/work/carrefour/deep", conhecidas), "/work/carrefour/deep");
  assert.equal(paginaDe("/services/discovery", conhecidas), "/services/discovery");
});

test("página: caminho inventado vira outra, e não incha o mapa", () => {
  for (const p of ["/work/inventado", "/wp-admin", "/services/x", "work", "/work/carrefour/deep/x", 7, null])
    assert.equal(paginaDe(p, conhecidas), "outra", String(p));
});

test("dia: vira à meia-noite de Brasília, não de Greenwich", () => {
  assert.equal(diaDe(new Date("2026-11-28T02:59:59Z")), "2026-11-27");
  assert.equal(diaDe(new Date("2026-11-28T03:00:00Z")), "2026-11-28");
});
