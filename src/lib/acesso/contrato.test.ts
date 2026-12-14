import { test } from "node:test";
import assert from "node:assert/strict";

import { assinar } from "../leads/assinatura.ts";
import {
  abrirPasses,
  assinaturaValida,
  comPasse,
  gerarHashDeSenha,
  lerEventoDecisao,
  lerEventoPolitica,
  pedidoIdDe,
  PEDIDO_ID,
  selarPasses,
  senhaConfere,
} from "./contrato.ts";

const AGORA = 1_765_324_800_000;
const carimbo = String(AGORA / 1000);

test("assinatura do OS: aceita dentro de 5 min, recusa fora, adulterada ou com outro segredo", () => {
  const corpo = '{"a":1}';
  const sig = assinar(corpo, carimbo, "s");
  assert.equal(assinaturaValida(corpo, carimbo, sig, "s", AGORA), true);
  assert.equal(assinaturaValida(corpo, carimbo, sig, "s", AGORA + 301_000), false);
  assert.equal(assinaturaValida('{"a":2}', carimbo, sig, "s", AGORA), false);
  assert.equal(assinaturaValida(corpo, carimbo, sig, "outro", AGORA), false);
  assert.equal(assinaturaValida(corpo, null, sig, "s", AGORA), false);
  assert.equal(assinaturaValida(corpo, "1e3", sig, "s", AGORA), false);
});

const base = { idEvento: "evt_abcdefgh12", caseSlug: "ptar", modo: "aprovacao", epoca: 0, atualizadoEm: "2026-12-14T10:00:00Z" };

test("política: contrato fechado", () => {
  assert.ok(lerEventoPolitica(base));
  assert.equal(lerEventoPolitica({ ...base, extra: 1 }), null);
  assert.equal(lerEventoPolitica({ ...base, modo: "admin" }), null);
  assert.equal(lerEventoPolitica({ ...base, caseSlug: "../x" }), null);
  assert.equal(lerEventoPolitica({ ...base, epoca: -1 }), null);
  assert.equal(lerEventoPolitica({ ...base, epoca: 1.5 }), null);
  assert.equal(lerEventoPolitica({ ...base, idEvento: "x" }), null);
  assert.equal(lerEventoPolitica({ ...base, senhaHash: "scrypt$..." }), null, "hash fora do modo senha");
  assert.equal(lerEventoPolitica({ ...base, modo: "senha" }), null, "senha sem hash");
  assert.equal(lerEventoPolitica([base]), null);
});

test("política senha: só hash scrypt no formato e com N sob o teto", async () => {
  const hash = await gerarHashDeSenha("correta-cavalo", 16384);
  assert.ok(lerEventoPolitica({ ...base, modo: "senha", senhaHash: hash }));
  const caro = hash.replace("scrypt$16384$", "scrypt$1048576$");
  assert.equal(lerEventoPolitica({ ...base, modo: "senha", senhaHash: caro }), null);
  assert.equal(lerEventoPolitica({ ...base, modo: "senha", senhaHash: "senha-em-claro" }), null);
});

test("senha: confere a certa, recusa a errada e hash ausente", async () => {
  const hash = await gerarHashDeSenha("correta-cavalo", 16384);
  assert.equal(await senhaConfere("correta-cavalo", hash), true);
  assert.equal(await senhaConfere("errada", hash), false);
  assert.equal(await senhaConfere("correta-cavalo", undefined), false);
  assert.equal(await senhaConfere("", hash), false);
});

test("decisão: contrato fechado", () => {
  const d = { idEvento: "evt_abcdefgh12", pedidoId: pedidoIdDe("uid1", "ptar"), decisao: "aprovado", em: "2026-12-14T10:00:00Z" };
  assert.ok(lerEventoDecisao(d));
  assert.equal(lerEventoDecisao({ ...d, uid: "outro" }), null, "decisão não escolhe uid");
  assert.equal(lerEventoDecisao({ ...d, caseSlug: "outro" }), null, "decisão não escolhe case");
  assert.equal(lerEventoDecisao({ ...d, decisao: "true" }), null);
  assert.equal(lerEventoDecisao({ ...d, pedidoId: "acs_123" }), null);
});

test("pedidoId: determinístico por pessoa e case, e diferente entre eles", () => {
  assert.match(pedidoIdDe("u", "a"), PEDIDO_ID);
  assert.equal(pedidoIdDe("u", "a"), pedidoIdDe("u", "a"));
  assert.notEqual(pedidoIdDe("u", "a"), pedidoIdDe("u", "b"));
  assert.notEqual(pedidoIdDe("u", "a"), pedidoIdDe("v", "a"));
});

test("passe: abre o que o site selou, recusa adulterado, vencido e de outra chave", () => {
  const p = { s: "ptar", e: 2, x: AGORA / 1000 + 60, m: "a@b.com" };
  const valor = selarPasses([p], "k");
  assert.deepEqual(abrirPasses(valor, "k", AGORA), [p]);
  assert.deepEqual(abrirPasses(valor, "k2", AGORA), []);
  assert.deepEqual(abrirPasses(valor, "k", AGORA + 61_000), []);
  const [conteudo, selo] = valor.split(".");
  const forjado = Buffer.from(JSON.stringify([{ ...p, e: 99 }])).toString("base64url");
  assert.deepEqual(abrirPasses(`${forjado}.${selo}`, "k", AGORA), []);
  assert.deepEqual(abrirPasses(conteudo, "k", AGORA), []);
});

test("passe: novo do mesmo case substitui, outros ficam", () => {
  const a = { s: "a", e: 0, x: 9, m: "" }, b = { s: "b", e: 0, x: 9, m: "" };
  assert.deepEqual(comPasse([a, b], { ...a, e: 1 }), [b, { ...a, e: 1 }]);
});
