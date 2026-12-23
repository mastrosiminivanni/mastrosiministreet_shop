import AxeBuilder from "@axe-core/playwright";
import { expect, test, type BrowserContext, type Page } from "@playwright/test";

// Banco e cliente in due schede dello stesso browser: in modalità prova condividono la memoria.
const giorno = (n: number) => new Date(`2026-10-${String(n).padStart(2, "0")}T10:00:00+02:00`); // 5 ottobre 2026 = lunedì, Rutigliano

async function ultimoQr(banco: Page) {
  await expect(banco.getByRole("img", { name: /QR da far inquadrare/ })).toBeVisible();
  return banco.evaluate(
    () => (JSON.parse(localStorage["ms-tessera-prova"]) as { qr: { qr: string }[] }).qr.at(-1)!.qr,
  );
}
async function inquadra(context: BrowserContext, qr: string, n: number) {
  const cliente = await context.newPage();
  await cliente.emulateMedia({ reducedMotion: "reduce" });
  await cliente.clock.setFixedTime(giorno(n));
  await cliente.goto(`/tessera?prova=1#q=${qr}`);
  return cliente;
}
async function apriBanco(context: BrowserContext, n: number) {
  const banco = await context.newPage();
  await banco.clock.install({ time: giorno(n) });
  await banco.goto("/banco?prova=1");
  return banco;
}
const nuovaToppa = (p: Page) => p.getByRole("button", { name: "Nuova toppa" });

test.describe("tessera delle toppe (modalità prova)", () => {
  test("dal primo acquisto all'omaggio: il banco usa solo il suo pulsante", async ({ context }) => {
    for (let n = 0; n < 6; n++) {
      const banco = await apriBanco(context, 5 + n);
      await nuovaToppa(banco).click();
      const cliente = await inquadra(context, await ultimoQr(banco), 5 + n);
      if (n === 0) await cliente.getByRole("button", { name: "Sì, è la prima" }).click();
      await expect(cliente.getByRole("img", { name: /^Toppa di/ })).toHaveCount(n + 1);
      await expect(cliente).toHaveURL(/prova=1$/); // il QR è sparito dall'indirizzo
      await banco.clock.runFor(1500);
      if (n < 5) {
        await expect(banco.getByRole("heading", { name: "Fatto!" })).toBeVisible();
        await expect(banco.getByText(`Toppa ${n + 1} di 6`)).toBeVisible();
        await cliente.close();
      } else {
        await expect(cliente.getByRole("heading", { name: "Tessera piena!" })).toBeVisible();
        await banco.getByRole("button", { name: "Omaggio consegnato" }).click();
        await expect(banco.getByRole("heading", { name: "Omaggio consegnato" })).toBeVisible();
        await expect(cliente.getByRole("heading", { name: "Omaggio ritirato!" })).toBeVisible();
        await expect(cliente.getByRole("img", { name: /^Toppa di/ })).toHaveCount(0);
      }
      await banco.close();
    }
  });

  test("lo stesso giorno non si prendono due toppe, e un QR usato non serve a un amico", async ({
    context,
    browser,
  }) => {
    const banco = await apriBanco(context, 6);
    await expect(banco.locator(".cartello")).toHaveText("Noci");
    await nuovaToppa(banco).click();
    const qr = await ultimoQr(banco);
    const cliente = await inquadra(context, qr, 6);
    await cliente.getByRole("button", { name: "Sì, è la prima" }).click();
    await expect(cliente.getByRole("img", { name: /^Toppa di Noci/ })).toBeVisible();

    // un altro telefono con la foto dello stesso QR
    const archivio = await banco.evaluate(() => localStorage["ms-tessera-prova"] as string);
    const altro = await browser.newContext({ baseURL: "http://localhost:3100" });
    await altro.addInitScript((a) => localStorage.setItem("ms-tessera-prova", a), archivio);
    const amico = await inquadra(altro, qr, 6);
    await amico.getByRole("button", { name: "Sì, è la prima" }).click();
    await expect(amico.getByText("Questo QR è già stato usato")).toBeVisible();
    await altro.close();

    await banco.clock.runFor(1500);
    await banco.getByRole("button", { name: "Avanti" }).click();
    await nuovaToppa(banco).click();
    const ancora = await inquadra(context, await ultimoQr(banco), 6);
    await expect(ancora.getByText("La toppa di oggi c'è già")).toBeVisible();
    await expect(ancora.getByRole("img", { name: /^Toppa di/ })).toHaveCount(1);
    await banco.clock.runFor(1500);
    await expect(banco.getByRole("heading", { name: "Ha già la toppa di oggi" })).toBeVisible();
  });

  test("il QR scade da solo dopo due minuti", async ({ context }) => {
    const banco = await apriBanco(context, 7);
    await nuovaToppa(banco).click();
    const qr = await ultimoQr(banco);
    await banco.clock.runFor(125_000);
    await expect(banco.getByText(/è scaduto/)).toBeVisible();
    await expect(nuovaToppa(banco)).toBeVisible();
    const cliente = await context.newPage();
    await cliente.clock.setFixedTime(new Date(giorno(7).getTime() + 125_000));
    await cliente.goto(`/tessera?prova=1#q=${qr}`);
    await cliente.getByRole("button", { name: "Sì, è la prima" }).click();
    await expect(cliente.getByText("Questo QR è scaduto")).toBeVisible();
  });

  test("la tessera si riapre con il codice, e dal pannello si annulla una toppa", async ({
    context,
  }) => {
    const banco = await apriBanco(context, 8);
    await nuovaToppa(banco).click();
    const cliente = await inquadra(context, await ultimoQr(banco), 8);
    await cliente.getByRole("button", { name: "Sì, è la prima" }).click();
    await expect(cliente.getByRole("heading", { name: "Ti mancano 5 toppe" })).toBeVisible();
    const codice = (await cliente.getByText(/^MSS-/).textContent())!;

    // il telefono ha dimenticato la tessera
    await cliente.evaluate(() => localStorage.removeItem("ms-tessera"));
    await cliente.goto("/tessera?prova=1");
    await cliente.getByRole("button", { name: "Ho già una tessera" }).click();
    await cliente.getByLabel("Codice della tessera").fill("ccc ccc");
    await cliente.getByRole("button", { name: "Apri la tessera" }).click();
    await expect(cliente.getByText("Non trovo questa tessera")).toBeVisible();
    await cliente.getByLabel("Codice della tessera").fill(codice.toLowerCase());
    await cliente.getByRole("button", { name: "Apri la tessera" }).click();
    await expect(cliente.getByRole("img", { name: /^Toppa di Polignano/ })).toBeVisible();

    const pannello = await context.newPage();
    await pannello.goto("/admin?prova=1");
    await pannello.getByRole("button", { name: "Tessere" }).click();
    await expect(pannello.getByText("1 di 6")).toBeVisible();
    await pannello.getByText(codice).click();
    pannello.once("dialog", (d) => d.accept());
    await pannello.getByRole("button", { name: "Annulla" }).click();
    await expect(pannello.getByText("0 di 6")).toBeVisible();
    // regole: bastano 5 toppe
    await pannello.getByLabel("Quante toppe per l'omaggio").selectOption("5");
    await pannello.getByLabel(/Che cosa ricevono/).fill("una t-shirt");
    await pannello.getByRole("button", { name: "Salva le regole" }).click();
    await cliente.reload();
    await expect(cliente.getByText("Al quinto acquisto ti aspetta una t-shirt.")).toBeVisible();
  });

  test("la toppa si cuce davvero, poi va al suo posto", async ({ context }) => {
    const banco = await context.newPage();
    await banco.goto("/banco?prova=1");
    const scelta = banco.getByRole("button", { name: "Noci" });
    if (await scelta.isVisible().catch(() => false)) await scelta.click(); // giorno senza mercato
    await nuovaToppa(banco).click();
    const cliente = await context.newPage();
    await cliente.goto(`/tessera?prova=1#q=${await ultimoQr(banco)}`);
    await cliente.getByRole("button", { name: "Sì, è la prima" }).click();
    await expect(cliente.getByText(/^Cucio la toppa di/)).toBeAttached();
    await expect(cliente.getByRole("img", { name: /^Toppa di/ })).toBeVisible({ timeout: 15_000 });
    await expect(cliente.getByText(/^Cucio la toppa di/)).toHaveCount(0);
  });

  test("senza mercato si sceglie il paese; pagine riservate, senza testata e senza banner", async ({
    page,
  }) => {
    await page.clock.setFixedTime(new Date("2026-12-25T10:00:00+01:00"));
    await page.goto("/banco?prova=1");
    await expect(page.getByRole("heading", { name: "Dove siete oggi?" })).toBeVisible();
    await page.getByRole("button", { name: "Castellana Grotte" }).click();
    await expect(nuovaToppa(page)).toBeVisible();
    for (const indirizzo of ["/banco?prova=1", "/tessera?prova=1"]) {
      await page.goto(indirizzo);
      await expect(page.locator("[data-tutto-schermo]")).toBeVisible();
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
      await expect(page.locator("body > header")).toBeHidden();
      await expect(page.locator("footer")).toBeHidden();
      await expect(page.getByRole("dialog", { name: "Cookie" })).toHaveCount(0);
    }
  });

  test("accessibilità di tessera, banco e pannello", async ({ context }) => {
    const banco = await apriBanco(context, 9);
    const controlla = async (p: Page) => {
      const r = await new AxeBuilder({ page: p }).withTags(["wcag2a", "wcag2aa"]).analyze();
      expect(r.violations.map((v) => `${v.id}: ${v.nodes[0].target.join(" ")}`)).toEqual([]);
    };
    await controlla(banco);
    await nuovaToppa(banco).click();
    const qr = await ultimoQr(banco);
    await controlla(banco);
    const cliente = await inquadra(context, qr, 9);
    await expect(cliente.getByRole("button", { name: "Sì, è la prima" })).toBeVisible();
    await controlla(cliente);
    await cliente.getByRole("button", { name: "Sì, è la prima" }).click();
    await expect(cliente.getByRole("img", { name: /^Toppa di/ })).toBeVisible();
    await controlla(cliente);
    const pannello = await context.newPage();
    await pannello.goto("/admin?prova=1");
    await pannello.getByRole("button", { name: "Tessere" }).click();
    await expect(pannello.getByText("1 di 6")).toBeVisible();
    await controlla(pannello);
  });
});
