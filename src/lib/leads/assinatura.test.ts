import { test } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";

import { assinar, ID_EXTERNO } from "./assinatura.ts";

test("assinatura: HMAC sobre carimbo.corpo, no formato sha256=<hex>", () => {
  const corpo = JSON.stringify({ idExterno: "site_0123456789abcdef01234567" });
  const esperado = createHmac("sha256", "segredo").update(`1765324800.${corpo}`).digest("hex");
  assert.equal(assinar(corpo, "1765324800", "segredo"), `sha256=${esperado}`);
});

test("assinatura: carimbo diferente muda a assinatura (anti-replay do OS)", () => {
  assert.notEqual(assinar("{}", "1", "s"), assinar("{}", "2", "s"));
});

test("idExterno: só o formato que o site gera passa", () => {
  assert.ok(ID_EXTERNO.test("site_0123456789abcdef01234567"));
  for (const ruim of ["site_123", "lead_0123456789abcdef01234567", "site_0123456789abcdef01234567/../x", "../eventos"]) {
    assert.equal(ID_EXTERNO.test(ruim), false, ruim);
  }
});
