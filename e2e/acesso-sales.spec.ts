import { createHmac, randomBytes, scryptSync } from "node:crypto";

import { expect, test, type APIRequestContext, type Page } from "@playwright/test";

/**
 * ADR-043: o Sales do OS controla o acesso à camada privada dos cases.
 *
 * Aqui o teste FAZ O PAPEL DO SALES: assina política e decisão com o mesmo segredo que a
 * Vercel teria (`SALES_ACESSO_SEGREDO` do playwright.config.ts). A assinatura é escrita à mão,
 * de propósito, como referência do que o OS tem que mandar.
 *
 * Usa só o case `sigilo` do seed do emulador, para não mexer no gate dos outros testes.
 */

const SEGREDO = "segredo-de-teste-e2e";
const PROJETO = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? "portfolio-6a82b";
const EMULADOR = process.env.NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR_HOST ?? "127.0.0.1:9099";
const FIRESTORE = "127.0.0.1:8080";
const CASE = "sigilo";

let epoca = 1;
const idEvento = () => `evt_${randomBytes(8).toString("hex")}`;

function hashScrypt(senha: string) {
  const sal = randomBytes(16);
  const k = scryptSync(senha.normalize("NFC"), sal, 32, { N: 16384, r: 8, p: 1 });
  return `scrypt$16384$8$1$${sal.toString("base64url")}$${k.toString("base64url")}`;
}

async function postarComoSales(request: APIRequestContext, rota: string, dados: unknown, segredo = SEGREDO) {
  const corpo = JSON.stringify(dados);
  const carimbo = String(Math.floor(Date.now() / 1000));
  const assinatura = `sha256=${createHmac("sha256", segredo).update(`${carimbo}.${corpo}`).digest("hex")}`;
  return request.post(rota, {
    data: corpo,
    headers: { "Content-Type": "application/json", "X-Caaju-Carimbo": carimbo, "X-Caaju-Assinatura": assinatura },
  });
}

async function definirModo(request: APIRequestContext, modo: string, extra: Record<string, unknown> = {}) {
  epoca += 1;
  const r = await postarComoSales(request, "/api/access/politica", {
    idEvento: idEvento(),
    caseSlug: CASE,
    modo,
    epoca,
    atualizadoEm: new Date().toISOString(),
    ...extra,
  });
  expect(r.status()).toBe(200);
}

async function ultimoLinkPara(email: string): Promise<string> {
  const res = await fetch(`http://${EMULADOR}/emulator/v1/projects/${PROJETO}/oobCodes`);
  const { oobCodes } = (await res.json()) as { oobCodes: { email: string; oobLink: string; requestType: string }[] };
  const ultimo = oobCodes.filter((c) => c.email === email && c.requestType === "EMAIL_SIGNIN").at(-1);
  if (!ultimo) throw new Error(`nenhum link para ${email}`);
  return ultimo.oobLink;
}

/** O pedido que o site abriu para este e-mail, lido do emulador (o OS recebe o id no aviso). */
async function pedidoDe(email: string): Promise<string> {
  const res = await fetch(
    `http://${FIRESTORE}/v1/projects/${PROJETO}/databases/(default)/documents/caseAccessRequests?pageSize=300`,
    { headers: { Authorization: "Bearer owner" } },
  );
  const { documents = [] } = (await res.json()) as {
    documents?: { name: string; fields: { email?: { stringValue: string } } }[];
  };
  const doc = documents.find((d) => d.fields.email?.stringValue === email);
  if (!doc) throw new Error(`nenhum pedido para ${email}`);
  return doc.name.split("/").at(-1)!;
}

async function entrarPorLink(page: Page, email: string) {
  await page.goto(`/work/${CASE}/deep`);
  await expect(page).toHaveURL(/\/access\?next=/);
  await page.getByLabel(/work email/i).fill(email);
  await page.getByRole("button", { name: /send me the link/i }).click();
  await expect(page.getByText(/check your inbox/i)).toBeVisible();
  await page.goto(await ultimoLinkPara(email));
}

test.describe("acesso aos cases controlado pelo Sales (ADR-043)", () => {
  test("a porta do Sales recusa quem não assina, assina com outro segredo ou quebra o contrato", async ({ request }) => {
    const dados = { idEvento: idEvento(), caseSlug: CASE, modo: "livre", epoca: 999, atualizadoEm: new Date().toISOString() };
    expect((await request.post("/api/access/politica", { data: dados })).status()).toBe(401);
    expect((await postarComoSales(request, "/api/access/politica", dados, "chute")).status()).toBe(401);
    expect((await postarComoSales(request, "/api/access/politica", { ...dados, extra: 1 })).status()).toBe(422);
    const forjada = { idEvento: idEvento(), pedidoId: "acs_000000000000000000000000", decisao: "aprovado", em: new Date().toISOString() };
    expect((await request.post("/api/access/decisao", { data: forjada })).status()).toBe(401);
  });

  test("senha: errada não abre, certa abre, e trocar a senha derruba o passe", async ({ page, request }) => {
    await definirModo(request, "senha", { senhaHash: hashScrypt("cajueiro-2026") });

    await page.goto(`/work/${CASE}/deep`);
    await expect(page).toHaveURL(/\/access\?next=/);
    await page.getByLabel(/work email/i).fill("senha-e2e@acme-teste.com");
    await page.getByLabel(/^password$/i).fill("errada");
    await page.getByRole("button", { name: /open the case/i }).click();
    await expect(page.locator("#senha-erro")).toContainText(/didn't work/i);

    await page.getByLabel(/^password$/i).fill("cajueiro-2026");
    await page.getByRole("button", { name: /open the case/i }).click();
    await expect(page).toHaveURL(new RegExp(`/work/${CASE}/deep$`));
    await expect(page.getByText("senha-e2e@acme-teste.com", { exact: false }).first()).toBeVisible();

    // Senha nova no Sales = época nova: o passe antigo morre na requisição seguinte.
    await definirModo(request, "senha", { senhaHash: hashScrypt("nova-senha") });
    await page.goto(`/work/${CASE}/deep`);
    await expect(page).toHaveURL(/\/access\?next=/);
  });

  test("aprovação: e-mail provado espera; só a decisão assinada do Sales abre; revogar fecha", async ({ page, request, context }) => {
    await definirModo(request, "aprovacao");
    const email = `aprov-${Date.now()}@acme-teste.com`;

    await entrarPorLink(page, email);
    await expect(page).toHaveURL(new RegExp(`/work/${CASE}/deep$`));
    await expect(page.getByRole("heading", { name: /your request is with us/i })).toBeVisible();

    // O front não tem flag nenhuma para virar: cookie inventado não muda nada.
    await context.addCookies([{ name: "aprovado", value: "true", url: "http://localhost:3000" }]);
    await page.reload();
    await expect(page.getByRole("heading", { name: /your request is with us/i })).toBeVisible();

    const pedidoId = await pedidoDe(email);
    const aprovar = { idEvento: idEvento(), pedidoId, decisao: "aprovado", em: new Date().toISOString() };
    expect((await postarComoSales(request, "/api/access/decisao", aprovar)).status()).toBe(200);
    // Reenvio do mesmo evento é idempotente.
    expect(await (await postarComoSales(request, "/api/access/decisao", aprovar)).json()).toEqual({ status: "repetido" });

    await page.reload();
    await expect(page.getByText(/confidential ·/i).first()).toBeVisible();
    await expect(page.getByText(email, { exact: false }).first()).toBeVisible();

    const revogar = { idEvento: idEvento(), pedidoId, decisao: "revogado", em: new Date(Date.now() + 1000).toISOString() };
    expect((await postarComoSales(request, "/api/access/decisao", revogar)).status()).toBe(200);
    await page.reload();
    await expect(page.getByRole("heading", { name: /can't open this one/i })).toBeVisible();
  });

  test("livre: abre sem e-mail nem cookie, e sem aviso de NDA", async ({ page, request }) => {
    await definirModo(request, "livre");
    await page.goto(`/work/${CASE}/deep`);
    await expect(page).toHaveURL(new RegExp(`/work/${CASE}/deep$`));
    await expect(page.getByText(/full case/i)).toBeVisible();
    await expect(page.getByText(/shared under NDA/i)).toHaveCount(0);
  });
});
