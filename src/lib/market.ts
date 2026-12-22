import { MARKETS, type Market } from "@/data/markets";

/** Mercato del giorno (null di domenica: tappe speciali). */
export function marketForDate(date: Date): Market | null {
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

/** Chilometri in linea d'aria tra due mercati (formula dell'emisenoverso). Si arrotonda solo quando si scrive. */
export function kmTra(a: Pick<Market, "lat" | "lng">, b: Pick<Market, "lat" | "lng">): number {
  const r = (g: number) => (g * Math.PI) / 180;
  const h =
    Math.sin(r(b.lat - a.lat) / 2) ** 2 +
    Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lng - a.lng) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}
