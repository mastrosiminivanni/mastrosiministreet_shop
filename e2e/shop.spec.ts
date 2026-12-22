import { expect, test } from "@playwright/test";

const capi = 'main ul li a[href^="/shop/"]';

test("i filtri restano nell'indirizzo: tornando da un capo l'elenco è ancora filtrato", async ({
  page,
}) => {
  await page.goto("/shop/");
  const tutti = await page.locator(capi).count();
  await page
    .getByRole("group", { name: "Reparti" })
    .getByRole("button", { name: /^Felpe/ })
    .click();
  await expect(page).toHaveURL(/\?reparto=felpe$/);
  const felpe = await page.locator(capi).count();
  expect(felpe).toBeGreaterThan(0);
  expect(felpe).toBeLessThan(tutti);

  await page.locator(capi).first().click();
  await expect(page).toHaveURL(/\/shop\/[^/?]+\/?$/);
  await page.goBack();
  await expect(page).toHaveURL(/\?reparto=felpe$/);
  await expect(page.locator(capi)).toHaveCount(felpe);
});

test("la finestra dei filtri: prezzo, elenco vuoto e «Azzera»", async ({ page }) => {
  await page.goto("/shop/");
  const tutti = await page.locator(capi).count();
  await page.getByRole("button", { name: "Filtri" }).click();
  const finestra = page.getByRole("dialog", { name: "Filtri" });
  await expect(finestra).toBeVisible();
  await finestra
    .getByRole("button", { name: /^Fino a/ })
    .first()
    .click();
  await finestra.getByRole("button", { name: /^Mostra \d+ cap/ }).click();
  await expect(finestra).toBeHidden();
  expect(await page.locator(capi).count()).toBeLessThan(tutti);

  await page.goto("/shop/?prezzo=1");
  await expect(page.getByText("Niente con questi filtri")).toBeVisible();
  await page.getByRole("button", { name: "Azzera i filtri" }).click();
  await expect(page.locator(capi)).toHaveCount(tutti);
});

test("«Tienilo da parte» copia il messaggio con capo, prezzo, taglia e link", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await context.route(/ig\.me/, (r) => r.fulfill({ body: "chat" }));
  await page.goto("/shop/");
  await page.locator(capi).first().click();
  await expect(page).toHaveURL(/\/shop\/[^/?]+\/?$/);
  const titolo = await page.getByRole("heading", { level: 1 }).innerText();
  const taglie = page.getByRole("group", { name: /Che taglia ti serve/ }).getByRole("button");
  const scelta = (await taglie.count()) ? await taglie.first().innerText() : "";
  if (scelta) await taglie.first().click();
  await page.getByRole("link", { name: "Tienilo da parte" }).click();
  await page.bringToFront();
  await expect(page.getByText("Messaggio copiato")).toBeVisible();
  const testo = await page.evaluate(() => navigator.clipboard.readText());
  expect(testo).toContain(titolo);
  expect(testo).toMatch(/\d+€/);
  if (scelta) expect(testo).toContain(`taglia ${scelta}`);
  expect(testo).toContain("https://mastrosiminishop.it/shop/");
});

for (const larghezza of [360, 390])
  test(`nessuna pagina esce di lato su un telefono da ${larghezza}px`, async ({ page }) => {
    await page.setViewportSize({ width: larghezza, height: 800 });
    const { items } = await (await page.request.get("/catalogo.json")).json();
    for (const indirizzo of [
      "/",
      "/shop/",
      `/shop/${items[0].slug}/`,
      "/dove-siamo/",
      "/dove-siamo/castellana-grotte/",
      "/chi-siamo/",
      "/contatti/",
      "/admin/?prova=1",
    ]) {
      await page.goto(indirizzo);
      const oltre = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(oltre, indirizzo).toBeLessThanOrEqual(0);
    }
  });
