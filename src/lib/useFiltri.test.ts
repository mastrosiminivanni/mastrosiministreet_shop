import { describe, expect, it } from "vitest";
import { leggiFiltri, scriviFiltri } from "./useFiltri";

describe("filtri nell'indirizzo", () => {
  it("andata e ritorno", () => {
    const q = "?reparto=giubbotti&taglia=L&prezzo=60&ordine=prezzo-asc&disponibili=1";
    expect(scriviFiltri(leggiFiltri(q))).toBe(q);
  });
  it("senza filtri l'indirizzo resta pulito", () => {
    expect(scriviFiltri(leggiFiltri(""))).toBe("");
  });
  it("valori sbagliati si ignorano", () => {
    expect(leggiFiltri("?reparto=cappelli&prezzo=abc&ordine=boh")).toEqual({
      reparto: "",
      taglia: "",
      prezzo: 0,
      ordine: "novita",
      disponibili: false,
    });
  });
});
