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

const ANNUNCI: CapoVinted[] = [
  {
    vintedId: "11121456026",
    slug: "piumino-nero-con-cappuccio-e-pelliccia-ecologica-mythic-56026",
    title: "Piumino nero con cappuccio e pelliccia ecologica Mythic",
    description:
      "Piumino nero Mythic, modello imbottito con cappuccio e morbida pelliccia ecologica grigio antracite. Cappuccio con bordo in pelliccia sintetica, chiusura frontale con zip, logo ricamato sul petto e maxi logo ricamato sulla schiena, polsini e fondo elasticizzati, tasche laterali. Stile streetwear, caldo e perfetto per l'autunno/inverno.",
    category: "felpa",
    price: 65,
    foto: 10,
    createdAt: "2026-12-07T09:05:00.000Z",
  },
  {
    vintedId: "11120949963",
    slug: "giubbotto-uomo-marrone-con-collo-in-pelliccia-bomber-invernale-49963",
    title: "Giubbotto uomo marrone con collo in pelliccia – Bomber invernale",
    description:
      "Giubbotto uomo invernale color marrone/tortora, dal design elegante e casual. Collo ampio effetto pelliccia, chiusura frontale con zip e bottoni automatici, tasche laterali, polsini e fondo a costine, interno trapuntato e imbottito. Perfetto per l'autunno/inverno con jeans, cargo e outfit casual.",
    category: "felpa",
    price: 60,
    foto: 7,
    createdAt: "2026-12-07T09:04:00.000Z",
  },
  {
    vintedId: "11105378288",
    slug: "felpa-hoodie-bianca-gothic-streetwear-graphic-print-78288",
    title: "Felpa hoodie bianca gothic streetwear con stampe grafiche",
    description:
      "Felpa bianca con cappuccio dal design streetwear originale: stampe decorative su entrambe le maniche e grande grafica illustrata sul retro. Tasca frontale a marsupio, polsini e fondo elasticizzati. Stile urban, gothic e Y2K, unisex.",
    category: "felpa",
    price: 25,
    foto: 4,
    createdAt: "2026-12-07T09:03:00.000Z",
  },
  {
    vintedId: "11105364078",
    slug: "felpa-hoodie-rosa-gothic-streetwear-graphic-print-blu-64078",
    title: "Felpa hoodie rosa gothic streetwear con stampe grafiche blu",
    description:
      "Felpa rosa con cappuccio dal design streetwear particolare, con stampe grafiche a contrasto blu e bianco sulle maniche e grande stampa illustrata sulla schiena. Tasca frontale a marsupio, polsini e fondo elasticizzati. Stile urban, gothic e Y2K, unisex.",
    category: "felpa",
    price: 25,
    foto: 3,
    createdAt: "2026-12-07T09:02:00.000Z",
  },
  {
    vintedId: "11105343264",
    slug: "felpa-hoodie-nera-gothic-streetwear-graphic-print-43264",
    title: "Felpa hoodie nera gothic streetwear con stampe grafiche",
    description:
      "Felpa nera con cappuccio dal design streetwear e gothic, con grafica ricca di dettagli: stampe decorative sulle maniche e grande stampa illustrata sulla schiena. Tasca frontale a marsupio, polsini e fondo elasticizzati. Stile urban e Y2K, unisex.",
    category: "felpa",
    price: 25,
    foto: 3,
    createdAt: "2026-12-07T09:01:00.000Z",
  },
];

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
