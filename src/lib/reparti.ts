import type { Category, Product } from "@/data/products";

/**
 * I reparti dello shop, come li cerca chi compra. Nel pannello le categorie sono meno (per esempio non c'è "giubbotti",
 * e i giubbotti finiscono in "Felpe"): qui il reparto si legge dal nome del capo, e solo se il nome non lo dice si usa
 * la categoria del pannello.
 */
export type Reparto =
  "giubbotti" | "maglioni" | "felpe" | "camicie" | "maglie" | "pantaloni" | "altro";

export const REPARTI: { id: Reparto; nome: string; parole: RegExp | null }[] = [
  {
    id: "giubbotti",
    nome: "Giubbotti e giacche",
    parole: /\b(giubb\w*|giacc\w*|piumin\w*|bomber|parka|cappott\w*|smanicat\w*|gilet|trench)\b/i,
  },
  {
    id: "maglioni",
    nome: "Maglioni e cardigan",
    parole: /\b(maglion\w*|cardigan|dolcevita|lupetto|pullover)\b/i,
  },
  { id: "felpe", nome: "Felpe", parole: /\b(felp\w*|hoodie)\b/i },
  { id: "camicie", nome: "Camicie", parole: /\b(camici\w*|overshirt)\b/i },
  {
    id: "maglie",
    nome: "Maglie e t-shirt",
    parole: /\b(magli[ae]|magliett\w*|t-?shirt|polo|long ?sleeve)\b/i,
  },
  {
    id: "pantaloni",
    nome: "Pantaloni e jeans",
    parole: /\b(pantalon\w*|jeans?|cargo|bermuda|shorts?|jogger)\b/i,
  },
  { id: "altro", nome: "Altro", parole: null },
];

const DA_CATEGORIA: Record<Category, Reparto> = {
  camicia: "camicie",
  felpa: "felpe",
  pantaloni: "pantaloni",
  jeans: "pantaloni",
  maglia: "maglie",
  cardigan: "maglioni",
  altro: "altro",
};

/** Il reparto del capo: vince la parola che nel nome viene prima ("Giubbotto con felpa interna" è un giubbotto). */
export function repartoDi(p: Pick<Product, "title" | "category">): Reparto {
  let trovato: { id: Reparto; dove: number } | null = null;
  for (const r of REPARTI) {
    const dove = r.parole ? p.title.search(r.parole) : -1;
    if (dove >= 0 && (!trovato || dove < trovato.dove)) trovato = { id: r.id, dove };
  }
  return trovato?.id ?? DA_CATEGORIA[p.category];
}

export const nomeReparto = (id: Reparto) => REPARTI.find((r) => r.id === id)!.nome;

/** I reparti che hanno almeno un capo, nell'ordine di REPARTI, con il numero di capi. */
export function repartiPresenti(products: Pick<Product, "title" | "category">[]) {
  return REPARTI.map((r) => ({
    ...r,
    n: products.filter((p) => repartoDi(p) === r.id).length,
  })).filter((r) => r.n > 0);
}

/**
 * Il nome del capo per le card: quelli presi da Vinted sono pieni di parole per la ricerca ("uomo", "Nuovo con cartellino",
 * "Taglia M") che qui si ripetono o si sanno già. Nella scheda del capo il nome resta intero.
 */
export function titoloBreve(titolo: string): string {
  const breve = titolo
    .split(/\s+[–—-]\s+/)[0]
    .replace(/\s+taglia\s+\S+$/i, "")
    .replace(/\s+uomo\b/i, "")
    .trim();
  const t = breve || titolo;
  return t.charAt(0).toUpperCase() + t.slice(1);
}

const ORDINE_TAGLIE = ["XS", "S", "M", "L", "XL", "XXL", "XXXL"];
/** Taglie in ordine di grandezza: prima le lettere, poi i numeri, poi il resto. */
export function ordinaTaglie(taglie: string[]): string[] {
  const peso = (t: string) => {
    const i = ORDINE_TAGLIE.indexOf(t.toUpperCase());
    return i >= 0 ? i : /^\d+$/.test(t) ? 100 + Number(t) : 1000;
  };
  return [...new Set(taglie)].sort((a, b) => peso(a) - peso(b) || a.localeCompare(b));
}

/** Il nome ancora più corto, per il cartellino dei capi che escono dal furgone: cosa è e come si riconosce, su una riga. */
export function titoloCorto(titolo: string, massimo = 27): string {
  let t = titoloBreve(titolo).split(/\s+con\s+|,/i)[0];
  while (t.length > massimo && t.includes(" ")) t = t.slice(0, t.lastIndexOf(" "));
  return t.replace(/(\s+(a|e|in|di|da))+$/i, "");
}
