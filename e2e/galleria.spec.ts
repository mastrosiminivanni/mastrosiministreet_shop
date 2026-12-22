import { expect, test } from "@playwright/test";

test("la galleria del capo si scorre e mostra il contatore", async ({ page }) => {
  // primo capo del catalogo con più di una foto
  const { items } = await (await page.request.get("/catalogo.json")).json();
  let indirizzo = "";
  for (const { slug } of items as { slug: string }[]) {
    const html = await (await page.request.get(`/shop/${slug}/`)).text();
    if (html.includes('aria-label="Foto 2"')) {
      indirizzo = `/shop/${slug}/`;
      break;
    }
  }
  test.skip(!indirizzo, "nessun capo con più foto nei dati locali");
  await page.goto(indirizzo);
  await expect(page.getByText(/^1 \/ \d+$/)).toBeVisible();
  await page.getByRole("button", { name: "Foto 2", exact: true }).click();
  await expect(page.getByText(/^2 \/ \d+$/)).toBeVisible();
});
