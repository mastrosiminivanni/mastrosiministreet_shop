import { readFileSync } from "node:fs";
import { get } from "node:https";
import { join } from "node:path";
import { cache } from "react";
import { VINTED_URL } from "@/data/markets";
import { CAPI_VINTED } from "@/data/capi-vinted";
import { SAMPLE_PRODUCTS, type Category, type Product } from "@/data/products";
import { descrizioneAuto } from "@/lib/seo-capo";
import { BUCKET_FOTO, SUPABASE_ANON_KEY, SUPABASE_URL, supabaseConfigurato } from "@/lib/supabase";

/** Una riga della tabella "products" di Supabase. */
type Riga = {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  category: string | null;
  price: number;
  sizes: string[];
  measurements: Record<string, number> | null;
  images: string[];
  stock: number;
  initial_stock: number | null;
  market_pickup: string[];
  created_at: string;
  updated_at?: string;
  status?: string;
  vinted_url?: string | null;
};

const CATEGORIE: Category[] = ["camicia", "felpa", "pantaloni", "jeans", "maglia", "cardigan", "altro"];
const urlFoto = (percorso: string) =>
  `${SUPABASE_URL}/storage/v1/object/public/${BUCKET_FOTO}/${percorso}`;
const piccola = (percorso: string) => percorso.replace(/(\.\w+)$/, "-s$1");

/** Nel pannello "Tutte le taglie" si scrive come taglia: nel sito diventa l'etichetta, non una taglia da filtrare. */
const TUTTE = /^tutte( le taglie)?$/i;

function daRiga(r: Riga): Product {
  const tutteLeTaglie = r.sizes.some((s) => TUTTE.test(s.trim()));
  const sizes = tutteLeTaglie ? [] : r.sizes;
  return {
    id: r.id,
    slug: r.slug,
    title: r.title,
    description:
      r.description?.trim() || descrizioneAuto({
        title: r.title,
        price: r.price,
        sizes,
        tutteLeTaglie,
        stock: r.status === "sold" ? 0 : r.stock,
        initialStock: r.initial_stock ?? undefined,
      }),
    category: (CATEGORIE as string[]).includes(r.category ?? "")
      ? (r.category as Category)
      : "altro",
    price: r.price,
    sizes,
    tutteLeTaglie,
    measurements: r.measurements ?? {},
    images: r.images.map(urlFoto),
    thumbs: r.images.map((p) => urlFoto(piccola(p))),
    // "venduto" nel pannello cambia solo lo stato: per il sito vuol dire zero pezzi
    stock: r.status === "sold" ? 0 : r.stock,
    initialStock: r.initial_stock ?? undefined,
    marketPickup: r.market_pickup ?? [],
    isExample: false,
    vintedUrl: r.vinted_url?.trim() || undefined,
    createdAt: r.created_at,
    updatedAt: r.updated_at ?? r.created_at,
  };
}

type VoceRitaglio = { foto: string; no?: string; w: number; h: number; retro?: { w: number; h: number } };

/** I ritagli dei capi, preparati da scripts/ritagli prima della costruzione del sito. Se mancano, il sito funziona lo stesso. */
const leggiRitagli = cache((): Record<string, VoceRitaglio> => {
  try {
    return JSON.parse(readFileSync(join(process.cwd(), "public/ritagli/indice.json"), "utf8"));
  } catch {
    return {};
  }
});

function conRitaglio(p: Product): Product {
  const v = leggiRitagli()[p.id];
  // il ritaglio vale solo per la foto da cui è stato fatto: se nel pannello la foto cambia, si aspetta quello nuovo
  if (!v || v.no || !p.images[0]?.endsWith(`/${v.foto}`)) return p;
  const src = `/ritagli/${p.id}.webp`;
  return {
    ...p,
    ritaglio: {
      src,
      w: v.w,
      h: v.h,
      ...(v.retro && { retro: { src: src.replace(".webp", "-retro.webp"), ...v.retro } }),
    },
  };
}

/** GET con parsing JSON, senza la cache di Next. Ha un limite di tempo (20 s, 3 tentativi): una richiesta appesa non deve bloccare pagine o pubblicazione. */
function leggiJsonUnaVolta<T>(indirizzo: string, intestazioni: Record<string, string>): Promise<T> {
  return new Promise((ok, no) => {
    const req = get(indirizzo, { headers: intestazioni, agent: false, timeout: 20000 }, (res) => {
      let testo = "";
      res.setEncoding("utf8");
      res.on("data", (pezzo) => (testo += pezzo));
      res.on("end", () => {
        if (!res.statusCode || res.statusCode >= 400)
          return no(new Error(`Supabase non risponde (HTTP ${res.statusCode}).`));
        try {
          ok(JSON.parse(testo) as T);
        } catch {
          no(new Error("Risposta di Supabase non leggibile."));
        }
      });
    });
    req.on("timeout", () => req.destroy(new Error("Supabase non risponde (tempo scaduto).")));
    req.on("error", no);
  });
}

async function leggiJson<T>(indirizzo: string, intestazioni: Record<string, string>): Promise<T> {
  for (let tentativo = 1; tentativo < 3; tentativo++) {
    try {
      return await leggiJsonUnaVolta<T>(indirizzo, intestazioni);
    } catch {
      // riprova: la rete può essere lenta a tratti
    }
  }
  return leggiJsonUnaVolta<T>(indirizzo, intestazioni); // ultimo tentativo: se fallisce, l'errore è vero
}

/**
 * I capi del sito. Con Supabase collegato legge quelli pubblicati (e venduti) al momento della costruzione del sito;
 * se non ce n'è nemmeno uno mostra i capi di esempio. Se Supabase non risponde la costruzione si ferma: meglio
 * nessuna pubblicazione che un sito con i capi finti per errore.
 */
/** Numero dell'annuncio Vinted, per riconoscere lo stesso capo tra pannello e file. */
const numeroVinted = (url?: string) => url?.match(/items\/(\d+)/)?.[1];

/** Aggiunge ai capi del pannello quelli di src/data/capi-vinted.ts (senza doppioni), dal più nuovo. */
function conCapiVinted(dalPannello: Product[]): Product[] {
  const giàPresenti = new Set(dalPannello.map((p) => numeroVinted(p.vintedUrl)).filter(Boolean));
  const slugUsati = new Set(dalPannello.map((p) => p.slug));
  const nuovi = CAPI_VINTED.filter(
    (p) => !giàPresenti.has(numeroVinted(p.vintedUrl)) && !slugUsati.has(p.slug),
  );
  return [...nuovi, ...dalPannello].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export const getProducts = cache(async (): Promise<Product[]> => {
  if (!supabaseConfigurato) return CAPI_VINTED.length ? conCapiVinted([]) : SAMPLE_PRODUCTS;
  const righe = await leggiJson<Riga[]>(
    `${SUPABASE_URL}/rest/v1/products?select=*&status=in.(published,sold)&order=created_at.desc`,
    {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
    },
  );
  const tutti = conCapiVinted(righe.map(daRiga).map(conRitaglio));
  return tutti.length ? tutti : SAMPLE_PRODUCTS;
});

export async function getProductBySlug(slug: string): Promise<Product | undefined> {
  return (await getProducts()).find((p) => p.slug === slug);
}

/** Link al profilo Vinted: quello scritto nel pannello, altrimenti quello di partenza. */
export const getVintedUrl = cache(async (): Promise<string> => {
  if (!supabaseConfigurato) return VINTED_URL;
  try {
    const righe = await leggiJson<{ value: string }[]>(
      `${SUPABASE_URL}/rest/v1/settings?select=value&key=eq.vinted_url`,
      {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      },
    );
    const v = righe[0]?.value?.trim();
    return v && /^https:\/\/([\w-]+\.)?vinted\.[a-z.]+\//i.test(v) ? v : VINTED_URL;
  } catch {
    return VINTED_URL; // tabella non ancora creata: il sito resta com'è
  }
});
