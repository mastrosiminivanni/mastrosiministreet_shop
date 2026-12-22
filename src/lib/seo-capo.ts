import { MARKETS } from "@/data/markets";
import { SITE_NAME } from "@/data/site";

/** "Felpa zip bordeaux" -> "felpa-zip-bordeaux": indirizzo leggibile (senza accenti né simboli). */
export function slugDa(titolo: string): string {
  return (
    titolo
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60)
      .replace(/-+$/g, "") || "capo"
  );
}

const elenco = (v: string[]) => (v.length > 1 ? `${v.slice(0, -1).join(", ")} e ${v[v.length - 1]}` : (v[0] ?? ""));

type DatiCapo = {
  title: string;
  price: number;
  sizes: string[];
  tutteLeTaglie?: boolean;
  /** Pezzi rimasti e pezzi iniziali: senza, il testo non dice "pezzo unico". */
  stock?: number;
  initialStock?: number;
};

const testoTaglie = (c: DatiCapo) =>
  c.tutteLeTaglie
    ? "tutte le taglie"
    : c.sizes.length
      ? `${c.sizes.length > 1 ? "taglie" : "taglia"} ${elenco(c.sizes)}`
      : "";

/**
 * Descrizione scritta dal sistema quando non ne hai messa una tua: nome del capo, taglie, prezzo, "nuovo", dove trovarlo.
 * Si legge nella scheda; una descrizione scritta a mano nel pannello ha sempre la precedenza.
 */
export function descrizioneAuto(c: DatiCapo): string {
  const taglie = testoTaglie(c) && `, ${c.tutteLeTaglie ? "in " : ""}${testoTaglie(c)}`;
  const capo = `${c.title}: capo nuovo${taglie}, a ${c.price}€.`;
  if (c.stock !== undefined && c.stock <= 0) return capo;
  const unico = !c.tutteLeTaglie && c.stock === 1 && (c.initialStock ?? 1) === 1;
  const paesi = elenco(MARKETS.map((m) => m.town));
  return `${capo} ${unico ? "Pezzo unico di" : "Lo trovi da"} ${SITE_NAME}, il furgone che ogni giorno è in un mercato diverso della Puglia (${paesi}). Passa a trovarci o scrivici su Instagram per prenotarlo.`;
}

/** Descrizione per i risultati di Google (circa 155 caratteri): nome, taglie, prezzo e dove si trova. */
export function descrizioneBreve(c: DatiCapo): string {
  const dettagli = ["Capo nuovo", testoTaglie(c), `${c.price}€`].filter(Boolean).join(", ");
  return `${c.title}. ${dettagli}. Al furgone nei mercati in provincia di Bari o su Instagram.`;
}

/** Titolo per Google: il prezzo resta sempre visibile, se serve si accorcia il nome (a fine parola). */
export function titoloCapo(c: Pick<DatiCapo, "title" | "price">, max = 60): string {
  const coda = ` a ${c.price}€`;
  if (c.title.length + coda.length <= max) return c.title + coda;
  const nome = c.title
    .slice(0, max - coda.length + 1)
    .replace(/\s+\S*$/, "")
    // niente trattini o parole di collegamento rimaste in fondo
    .replace(/(\s+(?:–|-|\/|e|a|o|con|in|di|da|dal|al|per))+$/i, "");
  return nome + coda;
}
