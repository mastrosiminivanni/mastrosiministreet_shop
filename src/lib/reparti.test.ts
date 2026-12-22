import { describe, expect, it } from "vitest";
import { ordinaTaglie, repartoDi, titoloBreve, titoloCorto } from "./reparti";

describe("repartoDi", () => {
  it.each([
    ["Piumino nero con cappuccio e pelliccia ecologica Mythic", "felpa", "giubbotti"],
    ["Giacca uomo con cappuccio bordeaux", "felpa", "giubbotti"],
    ["Maglione uomo nero a coste con mezza zip", "felpa", "maglioni"],
    ["Cardigan uomo beige", "cardigan", "maglioni"],
    ["Felpa hoodie rosa", "felpa", "felpe"],
    ["Maglia nera manica lunga", "maglia", "maglie"],
    ["Jeans uomo blu", "jeans", "pantaloni"],
    ["Camicia Just West in flanella", "camicia", "camicie"],
    ["Felpa sotto giacca", "felpa", "felpe"],
    ["Capo senza indizi", "camicia", "camicie"],
  ] as const)("%s", (title, category, atteso) => {
    expect(repartoDi({ title, category })).toBe(atteso);
  });
});

describe("titoloBreve", () => {
  it.each([
    ["Maglione uomo azzurro girocollo – Nuovo con cartellino", "Maglione azzurro girocollo"],
    [
      "giacca louis plein cerata blu navy con interno scozzese taglia L",
      "Giacca louis plein cerata blu navy con interno scozzese",
    ],
    ["Cardigan uomo beige effetto vintage – Taglia M – Nuovo", "Cardigan beige effetto vintage"],
    ["Felpa zip bordeaux", "Felpa zip bordeaux"],
    ["T-shirt bianca", "T-shirt bianca"],
  ])("%s", (intero, breve) => {
    expect(titoloBreve(intero)).toBe(breve);
  });
});

describe("ordinaTaglie", () => {
  it("dalla più piccola, senza doppioni", () => {
    expect(ordinaTaglie(["XL", "M", "46", "XXXL", "L", "M", "Unica", "44"])).toEqual([
      "M",
      "L",
      "XL",
      "XXXL",
      "44",
      "46",
      "Unica",
    ]);
  });
});

describe("titoloCorto", () => {
  it.each([
    ["Piumino nero uomo con cappuccio e pelliccia ecologica Mythic", "Piumino nero"],
    ["Pantaloni antracite a righe verticali eleganti", "Pantaloni antracite a righe"],
    ["Camicia JustWest a quadri grigio e nero con maniche", "Camicia JustWest a quadri"],
    ["Jeans", "Jeans"],
  ])("%s", (intero, corto) => {
    expect(titoloCorto(intero)).toBe(corto);
  });
});
