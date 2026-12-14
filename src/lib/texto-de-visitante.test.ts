import { test } from "node:test";
import assert from "node:assert/strict";

import { blocoDeVisitante, emailValido, escaparHtml, fusoDeVisitante, linhaDeVisitante } from "./texto-de-visitante.ts";
import { ipDoCliente } from "./ip.ts";

test("visitante: nome numa linha, sem link, sem invisível, com teto (ADR-042)", () => {
  const nome = linhaDeVisitante("Ana\n<b>Silva</b> https://golpe.com/pix‮​", 120);
  assert.equal(nome, "Ana <b>Silva</b> [link]");
  assert.equal(linhaDeVisitante("x".repeat(500), 120).length, 120);
  assert.equal(linhaDeVisitante(42, 120), "");
});

test("visitante: notas mantêm parágrafo, perdem controle e tamanho", () => {
  assert.equal(blocoDeVisitante("a\r\n\r\n\r\n\r\nb\u0007", 100), "a\n\nb");
  assert.equal(blocoDeVisitante("y".repeat(3000), 1500).length, 1500);
});

test("visitante: HTML vira texto no convite do Google Agenda", () => {
  assert.equal(escaparHtml('<a href="https://golpe">Confirme</a> & pronto'), "&lt;a href=&quot;https://golpe&quot;&gt;Confirme&lt;/a&gt; &amp; pronto");
});

test("visitante: fuso só no formato IANA", () => {
  assert.equal(fusoDeVisitante("America/Sao_Paulo"), "America/Sao_Paulo");
  assert.equal(fusoDeVisitante("America/Argentina/Buenos_Aires"), "America/Argentina/Buenos_Aires");
  for (const ruim of ["<script>", "UTC; DROP", "a".repeat(80), 3]) assert.equal(fusoDeVisitante(ruim), "");
});

test("visitante: e-mail de trabalho passa, e-mail de injeção não", () => {
  for (const ok of ["ana@empresa.com.br", "o'brien+site@xn--caj-hoa.com", "a.b@sub.dominio.io"]) assert.ok(emailValido(ok), ok);
  for (const ruim of ['"<script>"@x.co', "a@b", "a b@c.com", "a@b.c", "a,b@c.com", "a@-x.com", `${"a".repeat(65)}@x.com`]) {
    assert.equal(emailValido(ruim), false, ruim);
  }
});

test("ip: prefere o cabeçalho que a Vercel garante", () => {
  const h = (o: Record<string, string>) => ({ get: (n: string) => o[n] ?? null });
  assert.equal(ipDoCliente(h({ "x-vercel-forwarded-for": "1.1.1.1", "x-forwarded-for": "6.6.6.6, 1.1.1.1" })), "1.1.1.1");
  assert.equal(ipDoCliente(h({ "x-real-ip": "2.2.2.2", "x-forwarded-for": "6.6.6.6" })), "2.2.2.2");
  assert.equal(ipDoCliente(h({ "x-forwarded-for": "3.3.3.3, 9.9.9.9" })), "3.3.3.3");
  assert.equal(ipDoCliente(h({})), "");
});
