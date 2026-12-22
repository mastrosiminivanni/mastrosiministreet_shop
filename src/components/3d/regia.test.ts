import { describe, expect, it } from "vitest";
import {
  capoAlCentro,
  distanzaPer,
  IN_FILA,
  postoLargo,
  regiaCamera,
  regiaCapo,
  regiaFurgone,
  type Schermo,
} from "./regia";

const telefono: Schermo = { largo: false, forma: 390 / 788, alto: 788, spazio: 0.45 };
const computer: Schermo = { largo: true, forma: 1440 / 844, alto: 844, spazio: 0.76 };
const passi = Array.from({ length: 101 }, (_, i) => i / 100);

describe("la portiera", () => {
  it("è chiusa e al buio in cima, aperta e accesa prima che esca il primo capo", () => {
    for (const s of [telefono, computer]) {
      expect(regiaFurgone(0, s)).toMatchObject({ portiera: 0, luce: 0, lampadine: 0 });
      const primo = passi.find((p) => regiaCapo(p, 0, 6, s).presente > 0.5)!;
      expect(regiaFurgone(primo, s).luce).toBe(1);
      expect(regiaFurgone(primo, s).portiera).toBeGreaterThan(0.8);
    }
  });
});

describe("i capi su telefono", () => {
  it("passano tutti al centro, in ordine, e l'ultimo resta", () => {
    const centri = passi.map((p) => capoAlCentro(p, 6));
    expect(centri[0]).toBe(-1);
    expect(centri.at(-1)).toBe(5);
    centri.reduce((prima, ora) => (expect(ora).toBeGreaterThanOrEqual(prima), ora));
  });

  it("si legge al massimo un cartellino per volta", () => {
    for (const p of passi) {
      const leggibili = [0, 1, 2, 3, 4, 5].filter(
        (i) => regiaCapo(p, i, 6, telefono).etichetta > 0.5,
      );
      expect(leggibili.length).toBeLessThanOrEqual(1);
    }
  });

  it("quando il cartellino si legge il capo è fermo di fronte", () => {
    for (const p of passi)
      for (let i = 0; i < 6; i++) {
        const c = regiaCapo(p, i, 6, telefono);
        if (c.etichetta === 1) expect(Math.abs(Math.sin(c.giro))).toBeLessThan(0.3);
      }
  });
});

describe("i capi su computer", () => {
  it("alla fine sono in fila, uno per posto, tutti con nome e prezzo", () => {
    const fila = Array.from({ length: IN_FILA }, (_, i) => regiaCapo(1, i, 6, computer));
    expect(fila.every((c) => c.presente === 1 && c.etichetta === 1)).toBe(true);
    const x = fila.map((c) => c.x).sort((a, b) => a - b);
    for (let i = 1; i < x.length; i++) expect(x[i] - x[i - 1]).toBeGreaterThan(1.2);
    expect(regiaCapo(1, IN_FILA, 6, computer).presente).toBe(0); // il sesto è solo per il telefono
  });

  it("con un numero pari di capi la fila è simmetrica e nessuno si sovrappone", () => {
    const x = [0, 1, 2, 3].map((i) => postoLargo(i, 4).x).sort((a, b) => a - b);
    expect(x[0]).toBeCloseTo(-x[3]);
    expect(new Set(x).size).toBe(4);
  });
});

describe("la camera", () => {
  it("su telefono fa entrare il capo in larghezza, anche sui telefoni stretti e bassi", () => {
    for (const [w, h] of [
      [360, 584],
      [375, 611],
      [390, 788],
      [430, 876],
    ]) {
      const c = regiaCamera(1, { largo: false, forma: w / h, alto: h, spazio: 0.4 });
      expect(c.z - 2.5).toBeGreaterThanOrEqual(distanzaPer(1.75, w / h) - 1e-9);
    }
  });
});
