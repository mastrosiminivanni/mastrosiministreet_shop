import { expect, test } from "@playwright/test";

const apri = (quando: string) => new Date(quando);

test("a Natale il sito dice che siamo chiusi", async ({ page }) => {
  await page.clock.setFixedTime(apri("2026-12-25T10:00:00+01:00"));
  await page.goto("/");
  const banner = page.locator("section[aria-labelledby=oggi-titolo]");
  await expect(banner).toContainText("Oggi chiusi: Natale");
  await expect(banner).toContainText("Ci vediamo domani a Castellana Grotte");
  await expect(banner).not.toContainText("Aperti ora");
  await page.goto("/dove-siamo");
  await expect(page.locator("main")).toContainText("Oggi chiusi: Natale");
  await expect(page.locator("main")).toContainText("venerdì 1 gennaio (Capodanno)");
});

test("la vigilia, dopo le 13, rimanda a sabato 26", async ({ page }) => {
  await page.clock.setFixedTime(apri("2026-12-24T14:00:00+01:00"));
  await page.goto("/");
  const banner = page.locator("section[aria-labelledby=oggi-titolo]");
  await expect(banner).toContainText("ci vediamo sabato 26 dicembre a Castellana Grotte");
  await expect(banner).not.toContainText("domani");
});

test("il 26 dicembre siamo aperti a Castellana Grotte", async ({ page }) => {
  await page.clock.setFixedTime(apri("2026-12-26T10:00:00+01:00"));
  await page.goto("/");
  const banner = page.locator("section[aria-labelledby=oggi-titolo]");
  await expect(banner).toContainText("Aperti ora");
  await expect(banner).toContainText("Castellana Grotte");
});
