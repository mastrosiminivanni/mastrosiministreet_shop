import { SITE_URL } from "@/data/site";

/** Il messaggio che il cliente incolla nella chat: con nome, prezzo, taglia e link chi risponde sa subito di che capo si parla. */
export function messaggioPrenotazione(
  c: { title: string; price: number; slug: string },
  taglia: string,
): string {
  return `Ciao! Mi tenete da parte questo capo? ${c.title}, ${c.price}€${taglia ? `, taglia ${taglia}` : ""}. ${SITE_URL}/shop/${c.slug}/`;
}
