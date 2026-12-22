import { describe, expect, it } from "vitest";
import type { Product, Ritaglio } from "@/data/products";
import { capiInScena, MINIMO_IN_SCENA } from "./vetrina";

const ritaglio: Ritaglio = { src: "/ritagli/x.webp", w: 600, h: 800 };
let n = 0;
const capo = (title: string, extra: Partial<Product> = {}): Product => ({
  id: `c${++n}`,
  slug: `c${n}`,
  title,
  price: 25,
  category: "altro",
  sizes: ["M"],
  measurements: {},
  images: ["/x.webp"],
  stock: 1,
  marketPickup: [],
  isExample: true,
  createdAt: `2026-12-${String(n).padStart(2, "0")}`,
  ritaglio,
  ...extra,
});

describe("capiInScena", () => {
  it("prende un capo per reparto prima di ripeterne uno", () => {
    const capi = ["Felpa rosa", "Felpa nera", "Jeans blu", "Camicia a quadri"].map((t) => capo(t));
    const nomi = capiInScena(capi, 3).map((p) => p.title);
    expect(nomi.filter((t) => t.startsWith("Felpa"))).toHaveLength(1);
    expect(nomi).toHaveLength(3);
    expect(capiInScena(capi, 4)).toHaveLength(4);
  });

  it("nello stesso reparto passa davanti chi ha anche il retro", () => {
    const conRetro = capo("Felpa con retro", { ritaglio: { ...ritaglio, retro: ritaglio } });
    const capi = [conRetro, capo("Felpa più nuova"), capo("Jeans"), capo("Camicia")];
    expect(capiInScena(capi, 3)[0]).toBe(conRetro);
  });

  it("lascia fuori i venduti e quelli senza ritaglio", () => {
    const venduto = capo("Cardigan", { stock: 0 });
    const senza = capo("Piumino", { ritaglio: undefined });
    const buoni = [capo("Felpa"), capo("Jeans"), capo("Camicia")];
    const scelti = capiInScena([venduto, senza, ...buoni], 6);
    expect(new Set(scelti)).toEqual(new Set(buoni));
  });

  it("con troppo pochi capi la scena non parte", () => {
    const pochi = Array.from({ length: MINIMO_IN_SCENA - 1 }, () => capo("Felpa"));
    expect(capiInScena(pochi, 6)).toEqual([]);
  });
});
