import { expect, test } from "@playwright/test";

/**
 * Experiência gerativa (ADR-036, pendência 46). Exercita a CASCA, que é igual em todo
 * recurso: termo antes do envio, recusa que não manda nada, resposta desenhada e o 428
 * reabrindo o termo. Usa o "Tell us what's going wrong" da home.
 *
 * O OpenRouter não é chamado: no CI o gerador está desligado (sem `GERATIVO_ATIVO`) e a
 * rota responde o estático. Onde o teste precisa de uma resposta específica, a `/api/gerativo`
 * é interceptada no navegador.
 */
const DOR = "Every release makes the app more confusing and support tickets keep growing.";

test.describe("bloco gerativo", () => {
  test("termo vem antes; recusar não envia nada", async ({ page }) => {
    let pedidos = 0;
    page.on("request", (r) => {
      if (r.url().includes("/api/gerativo")) pedidos++;
    });
    await page.goto("/#whats-wrong");
    const secao = page.locator("#whats-wrong");
    await secao.getByRole("textbox").fill(DOR);
    await secao.getByRole("button", { name: "Show me where you'd start" }).click();

    const termo = page.getByRole("dialog", { name: "Before we generate anything" });
    await expect(termo).toBeVisible();
    await termo.getByRole("button", { name: "Not now" }).click();
    await expect(termo).toBeHidden();
    expect(pedidos).toBe(0);
  });

  test("aceitar envia e desenha a resposta com o aviso do estático", async ({ page }) => {
    await page.goto("/#whats-wrong");
    const secao = page.locator("#whats-wrong");
    await secao.getByRole("textbox").fill(DOR);
    await secao.getByRole("button", { name: "Show me where you'd start" }).click();
    await page.getByRole("button", { name: "I understand, let's go" }).click();

    await expect(secao.getByText("Three ways in, depending on where it hurts")).toBeVisible();
    await expect(secao.getByText(/version we wrote by hand/i)).toBeVisible();
  });

  test("428 do servidor reabre o termo", async ({ page }) => {
    await page.route("**/api/gerativo", (rota) => rota.fulfill({ status: 428, json: { erro: "termo" } }));
    await page.goto("/#whats-wrong");
    const secao = page.locator("#whats-wrong");
    await secao.getByRole("textbox").fill(DOR);
    await secao.getByRole("button", { name: "Show me where you'd start" }).click();
    await page.getByRole("button", { name: "I understand, let's go" }).click();
    await expect(page.getByRole("dialog", { name: "Before we generate anything" })).toBeVisible();
  });

  test("resposta do modelo vira componente, nunca HTML", async ({ page }) => {
    await page.route("**/api/gerativo", (rota) =>
      rota.fulfill({
        json: {
          origem: "modelo",
          blocos: [
            { tipo: "titulo", texto: "<img src=x onerror=alert(1)>" },
            { tipo: "acao", destino: "agendar", rotulo: "Book" },
          ],
        },
      }),
    );
    await page.goto("/#whats-wrong");
    const secao = page.locator("#whats-wrong");
    await secao.getByRole("textbox").fill(DOR);
    await secao.getByRole("button", { name: "Show me where you'd start" }).click();
    await page.getByRole("button", { name: "I understand, let's go" }).click();

    await expect(secao.getByText("<img src=x onerror=alert(1)>")).toBeVisible();
    await expect(secao.locator("img[src='x']")).toHaveCount(0);
    await expect(secao.getByRole("link", { name: "Book" })).toHaveAttribute("href", "/call#agendar");
  });
});
