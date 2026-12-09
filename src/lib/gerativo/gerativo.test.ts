import { test } from "node:test";
import assert from "node:assert/strict";

import { esquemaDeResposta } from "./catalogo.ts";
import { limparTexto } from "./higiene.ts";

test("higiene: tira e-mail, telefone, documento e link", () => {
  const sujo =
    "Sou a Ana, ana.souza@empresa.com.br, (21) 99876-5432, CPF 123.456.789-09, CNPJ 12.345.678/0001-90, veja https://empresa.com/x";
  const limpo = limparTexto(sujo, 500);
  for (const vazado of ["ana.souza@", "99876", "123.456.789", "12.345.678", "https://"]) {
    assert.ok(!limpo.includes(vazado), `vazou ${vazado}: ${limpo}`);
  }
  assert.match(limpo, /\[email\]/);
  assert.match(limpo, /\[telefone\]/);
  assert.match(limpo, /\[documento\]/);
  assert.match(limpo, /\[link\]/);
});

test("higiene: corta no limite, junta espaço e ignora o que não é texto", () => {
  assert.equal(limparTexto("  a\n\n b\t c  ", 100), "a b c");
  assert.equal(limparTexto("x".repeat(400), 280).length, 280);
  assert.equal(limparTexto(42, 100), "");
  assert.equal(limparTexto(undefined, 100), "");
});

test("higiene: texto comum passa intacto", () => {
  const frase = "We ship every week and the UI keeps drifting. Team of 12, two products.";
  assert.equal(limparTexto(frase, 280), frase);
});

const comparador = esquemaDeResposta(["titulo", "texto", "comparativo", "indicadores", "acao"], 6);

test("catálogo: aceita uma resposta válida", () => {
  const ok = comparador.safeParse({
    blocos: [
      { tipo: "titulo", texto: "Design: on your own or with us" },
      {
        tipo: "comparativo",
        rotuloA: "On your own",
        rotuloB: "With Caáju",
        linhas: [
          { aspecto: "Consistency", a: "Each person their way.", b: "One documented base." },
          { aspecto: "Rework", a: "Every sprint.", b: "Decisions stick." },
        ],
      },
      { tipo: "acao", destino: "agendar", rotulo: "Talk to us" },
    ],
  });
  assert.equal(ok.success, true);
});

test("catálogo: recusa link livre, HTML como tipo, campo a mais e bloco fora do recurso", () => {
  const casos = [
    { blocos: [{ tipo: "acao", destino: "https://evil.example", rotulo: "Click" }] },
    { blocos: [{ tipo: "html", texto: "<script>alert(1)</script>" }] },
    { blocos: [{ tipo: "titulo", texto: "Oi", href: "/x" }] },
    { blocos: [{ tipo: "aviso", texto: "aviso não é permitido no comparador" }] },
    { blocos: [] },
  ];
  for (const caso of casos) assert.equal(comparador.safeParse(caso).success, false, JSON.stringify(caso));
});

test("catálogo: limita o tamanho dos textos", () => {
  const longo = comparador.safeParse({ blocos: [{ tipo: "titulo", texto: "x".repeat(91) }] });
  assert.equal(longo.success, false);
});
