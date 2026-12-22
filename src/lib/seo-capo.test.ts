import { describe, expect, it } from "vitest";
import { descrizioneAuto, descrizioneBreve, slugDa, titoloCapo } from "./seo-capo";

describe("slugDa", () => {
  it("toglie accenti e simboli", () => {
    expect(slugDa("Felpa zip bordeaux")).toBe("felpa-zip-bordeaux");
    expect(slugDa("  Maglia à righe / nera!! ")).toBe("maglia-a-righe-nera");
  });
  it("non resta mai vuoto", () => expect(slugDa("???")).toBe("capo"));
});

describe("descrizioneAuto", () => {
  it("cita nome, taglie, prezzo e Instagram", () => {
    const d = descrizioneAuto({ title: "Jeans blu sfumato", price: 30, sizes: ["M", "L", "XL"] });
    expect(d).toContain("Jeans blu sfumato");
    expect(d).toContain("taglie M, L e XL");
    expect(d).toContain("30€");
    expect(d).toContain("Instagram");
    expect(d).not.toMatch(/—|–|vintage|usato/i);
  });
});

describe("descrizioneBreve", () => {
  it("sta nei risultati di Google e dice taglie e prezzo", () => {
    const d = descrizioneBreve({ title: "Felpa hoodie nera gothic streetwear con stampe grafiche", price: 25, sizes: [], tutteLeTaglie: true });
    expect(d.length).toBeLessThanOrEqual(160);
    expect(d).toContain("tutte le taglie");
    expect(d).toContain("25€");
  });
});

describe("descrizioneAuto e pezzi rimasti", () => {
  const capo = { title: "Jeans blu", price: 30, sizes: ["M"] };
  it("dice pezzo unico solo quando lo è", () => {
    expect(descrizioneAuto({ ...capo, stock: 1 })).toContain("Pezzo unico");
    expect(descrizioneAuto({ ...capo, stock: 3 })).not.toContain("Pezzo unico");
    expect(descrizioneAuto({ ...capo, stock: 1, initialStock: 3 })).not.toContain("Pezzo unico");
    expect(descrizioneAuto(capo)).toContain("taglia M");
  });
  it("un capo venduto non invita a prenotarlo", () => {
    expect(descrizioneAuto({ ...capo, stock: 0 })).not.toMatch(/prenotarlo|Instagram/);
  });
});

describe("titoloCapo", () => {
  it("il prezzo resta visibile anche con i nomi lunghi", () => {
    expect(titoloCapo({ title: "Jeans blu", price: 30 })).toBe("Jeans blu a 30€");
    const t = titoloCapo({ title: "Giubbotto uomo marrone con collo in pelliccia – Bomber invernale", price: 60 });
    expect(t.length).toBeLessThanOrEqual(60);
    expect(t).toBe("Giubbotto uomo marrone con collo in pelliccia – Bomber a 60€");
    expect(titoloCapo({ title: "Camicia uomo JustWest a quadri grigio e nero con maniche effetto doppio strato", price: 30 })).toMatch(/ a 30€$/);
  });
});
