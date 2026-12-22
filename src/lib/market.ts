import { CLOSURES, type Closure } from "@/data/closures";
import { MARKETS, MARKET_HOURS, type Market } from "@/data/markets";
import { SPECIAL_STOPS } from "@/data/special-stops";

/** "yyyy-mm-dd" con i campi locali della data (niente UTC: di notte cambierebbe giorno). */
export const isoGiorno = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** Da "yyyy-mm-dd" a data, a mezzogiorno. */
export const daIso = (iso: string) => new Date(`${iso}T12:00:00`);

export const giornoLeggibile = (iso: string) =>
  new Intl.DateTimeFormat("it-IT", { weekday: "long", day: "numeric", month: "long" }).format(daIso(iso));

/** Chiusura per festa in questa data, se c'è. */
export const chiusuraDel = (date: Date): Closure | undefined => CLOSURES.find((c) => c.date === isoGiorno(date));

/** Chiusure ancora da venire (oggi compreso); con un mercato, solo quelle che cadono nel suo giorno. */
export const chiusureDa = (oggi: Date, m?: Market): Closure[] =>
  CLOSURES.filter((c) => c.date >= isoGiorno(oggi) && (!m || daIso(c.date).getDay() === m.day));

/** Le chiusure per i dati strutturati di Google: apertura e chiusura a mezzanotte vogliono dire "chiuso tutto il giorno". */
export const chiusurePerGoogle = (elenco: Closure[]) =>
  elenco.map((c) => ({
    "@type": "OpeningHoursSpecification",
    opens: "00:00",
    closes: "00:00",
    validFrom: c.date,
    validThrough: c.date,
  }));

/** Mercato del giorno (null di domenica, quando ci sono le tappe speciali, e nei giorni di chiusura). */
export function marketForDate(date: Date): Market | null {
  if (chiusuraDel(date)) return null;
  return MARKETS.find((m) => m.day === date.getDay()) ?? null;
}

/** Prossimo mercato a partire da oggi (incluso). */
export function nextMarket(from: Date): Market {
  for (let i = 0; i < 7; i++) {
    const d = new Date(from);
    d.setDate(d.getDate() + i);
    const m = marketForDate(d);
    if (m) return m;
  }
  return MARKETS[0];
}

/**
 * Prossima tappa dopo oggi. Conta anche le tappe speciali e salta le chiusure.
 * `quando` è "domani" oppure "sabato 26 dicembre"; `breve` è "Domani" oppure "Sabato", dove lo spazio è poco.
 * `start` è l'ora di apertura, quando si sa.
 */
export function prossimaTappa(oggi: Date): { town: string; quando: string; breve: string; start?: string } {
  for (let i = 1; i <= 14; i++) {
    const d = new Date(oggi);
    d.setDate(d.getDate() + i);
    const speciale = SPECIAL_STOPS.find((s) => s.date === isoGiorno(d));
    const town = speciale?.town ?? marketForDate(d)?.town;
    if (!town) continue;
    const quando = i === 1 ? "domani" : giornoLeggibile(isoGiorno(d));
    const giorno = quando.split(" ")[0];
    return {
      town,
      quando,
      breve: giorno.charAt(0).toUpperCase() + giorno.slice(1),
      start: speciale ? speciale.start : MARKET_HOURS.start,
    };
  }
  return { town: MARKETS[0].town, quando: MARKETS[0].dayName.toLowerCase(), breve: MARKETS[0].dayName };
}

/** "Adesso" nel fuso orario italiano, a prescindere dal dispositivo/server. */
export function romeNow(): Date {
  return new Date(new Date().toLocaleString("en-US", { timeZone: "Europe/Rome" }));
}

export type Status = "prima" | "aperto" | "chiuso";

const minutes = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

/** Il banco è ancora da aprire, aperto o già chiuso, rispetto all'ora italiana `now`. */
export function statusAt(now: Date, start: string, end: string): Status {
  const t = now.getHours() * 60 + now.getMinutes();
  return t < minutes(start) ? "prima" : t < minutes(end) ? "aperto" : "chiuso";
}

/** Minuti da `now` all'ora di chiusura. */
export const minutiAllaChiusura = (now: Date, end: string) => minutes(end) - (now.getHours() * 60 + now.getMinutes());

/** Chilometri in linea d'aria tra due mercati (formula dell'emisenoverso). Si arrotonda solo quando si scrive. */
export function kmTra(a: Pick<Market, "lat" | "lng">, b: Pick<Market, "lat" | "lng">): number {
  const r = (g: number) => (g * Math.PI) / 180;
  const h =
    Math.sin(r(b.lat - a.lat) / 2) ** 2 +
    Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lng - a.lng) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}
