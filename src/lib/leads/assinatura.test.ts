import { test } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";

import { abrirLead, assinar, ID_EXTERNO, selarLead } from "./assinatura.ts";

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

test("selo do lead: só abre o que o próprio servidor selou, por 48 h (ADR-042)", () => {
  const id = "site_0123456789abcdef01234567";
  const agora = Date.UTC(2026, 11, 14, 12);
  const token = selarLead(id, "chave", agora);
  assert.equal(abrirLead(token, "chave", agora), id);
  assert.equal(abrirLead(token, "chave", agora + 47 * 3_600_000), id);
  assert.equal(abrirLead(token, "chave", agora + 50 * 3_600_000), null, "vencido");
  assert.equal(abrirLead(token, "outra", agora), null, "chave errada");
  assert.equal(abrirLead(id, "chave", agora), null, "idExterno puro não vale mais");
  const [, hora, selo] = token.split(".");
  assert.equal(abrirLead(`site_ffffffffffffffffffffffff.${hora}.${selo}`, "chave", agora), null, "selo de outro id");
  for (const lixo of [undefined, 42, "", "a.b.c", `${token}.x`, "x".repeat(200)]) assert.equal(abrirLead(lixo, "chave", agora), null);
});
