import { test } from "node:test";
import assert from "node:assert/strict";

import { esquemaDeResposta } from "./catalogo.ts";
import { limparTexto } from "./higiene.ts";
import { origemDe } from "./origem.ts";
import { pareceRobo } from "./robo.ts";
import { LINHAS, MAX_LINHA } from "./linhas-do-hero.ts";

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

const simulador = esquemaDeResposta(["titulo", "paleta", "texto", "acao"], 4);
const paletaBase = {
  tipo: "paleta",
  nome: "Calm",
  fonteTitulo: "geometrica",
  fonteTexto: "humanista",
  porque: "Because.",
  cores: [
    { papel: "fundo", nome: "Paper", hex: "#f7f6f2" },
    { papel: "texto", nome: "Ink", hex: "#1c1c22" },
    { papel: "primaria", nome: "Teal", hex: "#0f5c63" },
    { papel: "apoio", nome: "Stone", hex: "#8a8778" },
  ],
};

test("paleta: aceita #rrggbb e recusa qualquer outra coisa no lugar da cor", () => {
  assert.equal(simulador.safeParse({ blocos: [paletaBase] }).success, true);
  for (const hex of ["red", "#fff", "#12345g", "#123456; background:url(x)", "rgb(0,0,0)"]) {
    const cores = paletaBase.cores.map((c, i) => (i === 0 ? { ...c, hex } : c));
    assert.equal(simulador.safeParse({ blocos: [{ ...paletaBase, cores }] }).success, false, hex);
  }
});

test("paleta: fonte só da lista fechada (nada de baixar fonte de terceiro)", () => {
  assert.equal(simulador.safeParse({ blocos: [{ ...paletaBase, fonteTitulo: "Comic Sans" }] }).success, false);
});

test("etapas: só as seis do método", () => {
  const roadmap = esquemaDeResposta(["etapas"], 2);
  const ok = { tipo: "etapas", atual: "Discover", itens: ["Discover", "Structure", "Design"].map((etapa) => ({ etapa, texto: "x" })) };
  assert.equal(roadmap.safeParse({ blocos: [ok] }).success, true);
  assert.equal(roadmap.safeParse({ blocos: [{ ...ok, atual: "Launch" }] }).success, false);
});

test("círculo: os três anéis, com limite de tamanho", () => {
  const e = esquemaDeResposta(["circulo"], 2);
  assert.ok(e.safeParse({ blocos: [{ tipo: "circulo", porque: "a", como: "b", oque: "c" }] }).success);
  assert.ok(!e.safeParse({ blocos: [{ tipo: "circulo", porque: "a", como: "b" }] }).success);
  assert.ok(!e.safeParse({ blocos: [{ tipo: "circulo", porque: "x".repeat(221), como: "b", oque: "c" }] }).success);
});

test("origem: caixa certa e nada do endereço sai daqui", () => {
  const h = "caaju.com.br";
  assert.equal(origemDe("https://www.linkedin.com/feed/", "", h), "linkedin");
  assert.equal(origemDe("https://lnkd.in/abc", "", h), "linkedin");
  assert.equal(origemDe("", "?utm_source=LinkedIn", h), "linkedin");
  assert.equal(origemDe("", "?utm_source=newsletter", h), "campanha");
  assert.equal(origemDe("https://www.google.com/", "", h), "busca");
  assert.equal(origemDe("https://chatgpt.com/", "", h), "ia");
  assert.equal(origemDe("https://blog.qualquer.dev/post", "", h), "indicacao");
  assert.equal(origemDe("https://" + h + "/work", "", h), "direto");
  assert.equal(origemDe("", "", h), "direto");
  assert.equal(origemDe("não é url", "", h), "direto");
  // "google.com.evil.io" não é busca só por conter o nome: precisa ser o host do buscador.
  assert.equal(origemDe("https://notgoogle.example/", "", h), "indicacao");
});

test("hero: toda linha escrita à mão cabe no espaço reservado", () => {
  for (const linha of Object.values(LINHAS)) assert.ok(linha.length <= MAX_LINHA, linha);
});

test("robô: agente e script não gastam modelo; navegador de gente passa", () => {
  assert.ok(pareceRobo("Mozilla/5.0 (compatible; GPTBot/1.0)"));
  assert.ok(pareceRobo("Claude-User/1.0"));
  assert.ok(pareceRobo("python-requests/2.31"));
  assert.ok(pareceRobo(""));
  assert.ok(!pareceRobo("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1"));
});
