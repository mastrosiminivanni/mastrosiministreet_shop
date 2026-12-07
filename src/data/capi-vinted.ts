import type { Product } from "@/data/products";

/**
 * Capi presi dagli annunci Vinted e scritti qui (non nel pannello): titolo e prezzo sono quelli dell'annuncio,
 * la taglia NO (ci sono tutte), le foto sono le stesse dell'annuncio, salvate in public/foto/vinted/<numero annuncio>/.
 * Si aggiungono ai capi del pannello senza toccarli. Se un capo va inserito anche nel pannello, toglilo da qui
 * (il sito lo riconosce comunque dal link Vinted e non lo mostra due volte).
 *
 * Per segnarne uno come venduto: metti `stock: 0`.
 */
type CapoVinted = {
  /** Numero dell'annuncio su Vinted (quello nell'indirizzo vinted.it/items/<numero>). */
  vintedId: string;
  slug: string;
  title: string;
  description: string;
  category: Product["category"];
  price: number;
  /** Quante foto ci sono nella cartella dell'annuncio (1.webp, 2.webp, ...). */
  foto: number;
  stock?: number;
  createdAt: string;
};

// I 5 capi del 7/12/2026 (piumino Mythic, giubbotto marrone, 3 felpe hoodie) ora stanno nel pannello.
const ANNUNCI: CapoVinted[] = [];

export const CAPI_VINTED: Product[] = ANNUNCI.map((a) => {
  const foto = Array.from({ length: a.foto }, (_, i) => `/foto/vinted/${a.vintedId}/${i + 1}.webp`);
  return {
    id: `vinted-${a.vintedId}`,
    slug: a.slug,
    title: a.title,
    description: a.description,
    category: a.category,
    price: a.price,
    sizes: [],
    // Vanni ha tutte le taglie di questi capi: niente taglia dell'annuncio Vinted
    tutteLeTaglie: true,
    measurements: {},
    images: foto,
    stock: a.stock ?? 1,
    marketPickup: [],
    isExample: false,
    daFile: true,
    createdAt: a.createdAt,
    updatedAt: a.createdAt,
    vintedUrl: `https://www.vinted.it/items/${a.vintedId}`,
  };
});
