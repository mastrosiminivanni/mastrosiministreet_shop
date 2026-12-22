import { isSoldOut, type Product } from "@/data/products";
import { repartoDi } from "@/lib/reparti";

/** Con meno capi scontornati di così la scena non vale lo scorrimento in più: la prima schermata resta ferma. */
export const MINIMO_IN_SCENA = 3;

/**
 * I capi che escono dal furgone nella prima schermata: solo quelli scontornati bene e ancora in vendita, dal più nuovo,
 * uno per reparto finché si può, così si capisce subito che c'è di tutto. Nel reparto passa davanti chi ha anche la foto
 * del retro: il capo gira su se stesso e lo mostra.
 */
export function capiInScena(products: Product[], quanti: number): Product[] {
  const buoni = products
    .filter((p) => p.ritaglio && !isSoldOut(p))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const inOrdine = [
    ...buoni.filter((p) => p.ritaglio!.retro),
    ...buoni.filter((p) => !p.ritaglio!.retro),
  ];
  const scelti: Product[] = [];
  for (let giro = 1; scelti.length < Math.min(quanti, buoni.length); giro++)
    for (const p of inOrdine) {
      if (scelti.length === quanti) break;
      const giàNelReparto = scelti.filter((x) => repartoDi(x) === repartoDi(p)).length;
      if (!scelti.includes(p) && giàNelReparto < giro) scelti.push(p);
    }
  return scelti.length >= MINIMO_IN_SCENA ? scelti : [];
}
