// Genera le immagini di partenza del furgone (public/brand/poster-*.webp) fotografando la scena 3D vera su sfondo trasparente.
// Genera le versioni per il tema scuro e per il tema chiaro (suffisso -chiaro).
// Devono combaciare con la scena: telefono = riquadro 4:5 largo quanto lo schermo e centrato sul furgone (.palco-poster in
// globals.css), computer = tutta l'altezza della scena, 11:5.
// Uso: avvia il sito (npm run dev -- -p 3400), poi: node scripts/genera-poster.mjs http://localhost:3400
import { chromium } from "playwright";
import sharp from "sharp";

const base = process.argv[2] ?? "http://localhost:3400";
const formati = [
  { nome: "poster-mobile", viewport: { width: 420, height: 900 }, scala: 1.75, forma: 4 / 5 },
  { nome: "poster-desktop", viewport: { width: 1540, height: 756 }, scala: 1.25, forma: 11 / 5 },
];
const temi = [
  { tema: "dark", suffisso: "" },
  { tema: "light", suffisso: "-chiaro" },
];

const browser = await chromium.launch({
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
for (const { tema, suffisso } of temi)
  for (const f of formati) {
    const ctx = await browser.newContext({
      viewport: f.viewport,
      deviceScaleFactor: f.scala,
      hasTouch: f.viewport.width < 768,
      ignoreHTTPSErrors: true,
    });
    await ctx.addInitScript((t) => {
      try {
        localStorage.setItem("ms-consent", "denied");
        localStorage.setItem("ms-theme", t);
      } catch {}
      window.addEventListener("ms-van-ready", () => (window.__pronto = true));
    }, tema);
    const page = await ctx.newPage();
    await page.goto(`${base}/?poster`, { waitUntil: "domcontentloaded", timeout: 120000 });
    await page.waitForFunction(() => window.__pronto === true, null, { timeout: 120000 });
    await page.addStyleTag({
      content:
        "html,body,.palco{background:transparent!important} picture,header,footer,main>:not(.palco),body>:not(#main){display:none!important} .palco-inizio,.palco-frase{visibility:hidden!important}",
    });
    await page.waitForTimeout(4000); // il lampeggio dei fanali finisce
    // il centro del furgone nella scena, e il ritaglio attorno
    const clip = await page.evaluate((forma) => {
      const fermo = document.querySelector(".palco-fermo");
      const r = fermo.getBoundingClientRect();
      if (forma > 2) {
        const w = Math.min(r.width, r.height * forma);
        return { x: r.x + (r.width - w) / 2, y: r.y, width: w, height: r.height };
      }
      const h = r.width / forma;
      const posto = document.querySelector(".palco-posto").getBoundingClientRect();
      return { x: r.x, y: posto.y + posto.height / 2 - h / 2, width: r.width, height: h };
    }, f.forma);
    const png = await page.screenshot({ omitBackground: true, clip });
    await sharp(png)
      .webp({ quality: 64, alphaQuality: 80, effort: 6 })
      .toFile(`public/brand/${f.nome}${suffisso}.webp`);
    console.log(f.nome + suffisso, clip);
    await ctx.close();
  }
await browser.close();
