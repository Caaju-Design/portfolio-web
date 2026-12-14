import { test } from "node:test";
import assert from "node:assert/strict";

import { esquemaDeResposta } from "./catalogo.ts";
import { limparTexto } from "./higiene.ts";
import { limparSaida } from "./saida.ts";
import { site } from "../site.ts";
import { origemDe } from "./origem.ts";
import { enderecoProibido, urlAceita } from "./url-segura.ts";
import { extrair } from "./extrair.ts";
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

test("ssrf: só https público, sem IP, sem credencial, sem porta estranha", () => {
  assert.ok(urlAceita("https://empresa.com.br/sobre"));
  assert.ok(urlAceita("https://empresa.com:443/"));
  for (const ruim of [
    "http://empresa.com",
    "https://127.0.0.1/",
    "https://[::1]/",
    "https://169.254.169.254/latest/meta-data",
    "https://user:senha@empresa.com",
    "https://empresa.com:8080",
    "https://localhost/",
    "https://intranet/",
    "https://algo.internal/",
    "file:///etc/passwd",
    "javascript:alert(1)",
    "https://" + "a".repeat(300) + ".com",
    42,
  ]) assert.equal(urlAceita(ruim), null, String(ruim));
});

test("ssrf: endereço privado, local, metadados e mapeado são barrados", () => {
  for (const ip of ["10.0.0.1", "127.0.0.1", "172.20.1.1", "192.168.0.10", "169.254.169.254", "100.64.0.1", "0.0.0.0", "::1", "fd00::1", "fe80::1", "::ffff:10.0.0.1", "::ffff:127.0.0.1", "224.0.0.1", "lixo"]) {
    assert.ok(enderecoProibido(ip), ip);
  }
  for (const ip of ["8.8.8.8", "104.16.1.1", "2606:4700::1111"]) assert.ok(!enderecoProibido(ip), ip);
  // ADR-041: 6to4 e Teredo carregam IPv4 dentro.
  for (const ip of ["2002:a00:1::1", "2001:0:4136:e378::1", "2001::1"]) assert.ok(enderecoProibido(ip), ip);
});

test("ssrf: a auditoria não aponta para a infra da Caáju (ADR-041)", () => {
  const nosso = new URL(site.url).hostname;
  for (const u of [`https://os.${nosso}/sales/api/leads`, `https://n8n.${nosso}/webhook`, `https://${nosso}/`]) {
    assert.equal(urlAceita(u), null, u);
  }
  assert.ok(urlAceita("https://cliente.com.br/") !== null);
});

test("extrair: lê texto, ignora script e limpa contato", () => {
  const l = extrair(`<html lang="pt-BR"><head><title>Clínica &amp; Cia</title>
    <meta name="description" content="Fale: contato@clinica.com">
    <meta name="viewport" content="width=device-width"><script>alert("x")</script></head>
    <body><h1>Fisioterapia <b>para corredores</b></h1><h2>Como funciona</h2>
    <button>Agendar</button><img src="a.png"><img src="b.png" alt="b"><a href="/x">x</a><form></form></body></html>`);
  assert.equal(l.titulo, "Clínica & Cia");
  assert.equal(l.descricao, "Fale: [email]");
  assert.equal(l.idioma, "pt-BR");
  assert.ok(l.temViewport);
  assert.deepEqual(l.cabecalhos, ["Fisioterapia para corredores", "Como funciona"]);
  assert.deepEqual(l.chamadas, ["Agendar"]);
  assert.equal(l.imagens, 2);
  assert.equal(l.imagensSemAlt, 1);
  assert.equal(l.formularios, 1);
});

test("wireframe: seções só da lista, de 4 a 8", () => {
  const e = esquemaDeResposta(["wireframe"], 2);
  const s = (secao: string) => ({ secao, titulo: "t", texto: "x" });
  assert.ok(e.safeParse({ blocos: [{ tipo: "wireframe", pagina: "Home", secoes: ["hero", "prova", "faq", "cta"].map(s) }] }).success);
  assert.ok(!e.safeParse({ blocos: [{ tipo: "wireframe", pagina: "Home", secoes: ["hero", "prova", "faq"].map(s) }] }).success);
  assert.ok(!e.safeParse({ blocos: [{ tipo: "wireframe", pagina: "Home", secoes: ["hero", "prova", "faq", "iframe"].map(s) }] }).success);
});

test("saída: o modelo não consegue escrever contato nem link (ADR-041)", () => {
  const sujo = {
    blocos: [
      { tipo: "texto", texto: "Write to us at golpe@exemplo.com or https://exemplo.com/pix, call +55 21 99876-5432." },
      { tipo: "paleta", nome: "x", cores: [{ papel: "fundo", nome: "Ink", hex: "#101014" }], fonteTitulo: "mono", fonteTexto: "mono", porque: "ok" },
      { tipo: "acao", destino: "agendar", rotulo: "Book" },
    ],
  };
  const limpo = limparSaida(sujo);
  const texto = (limpo.blocos[0] as { texto: string }).texto;
  for (const vazado of ["golpe@", "https://", "99876"]) assert.ok(!texto.includes(vazado), `vazou ${vazado}: ${texto}`);
  assert.equal((limpo.blocos[1] as { cores: { hex: string }[] }).cores[0].hex, "#101014");
  assert.equal((limpo.blocos[2] as { destino: string }).destino, "agendar");
  assert.notEqual(limpo, sujo, "não muta a entrada");
});

test("saída: domínio solto vira [link], o nosso passa (ADR-042)", () => {
  const r = limparSaida({ blocos: [{ tipo: "texto", texto: "Pay at pix-caaju.com/pagar or caaju-suporte.com.br, details on caaju.com.br/call." }] });
  const t = (r.blocos[0] as { texto: string }).texto;
  assert.ok(!t.includes("pix-caaju.com") && !t.includes("caaju-suporte"), t);
  assert.ok(t.includes("caaju.com.br/call"), t);
  const normal = (limparSaida({ blocos: [{ tipo: "texto", texto: "We map flows in Node.js and Figma, e.g. onboarding." }] }).blocos[0] as { texto: string }).texto;
  assert.equal(normal, "We map flows in Node.js and Figma, e.g. onboarding.");
});
