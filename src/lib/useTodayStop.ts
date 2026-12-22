import { MARKET_HOURS, type Market } from "@/data/markets";
import { SPECIAL_STOPS } from "@/data/special-stops";
import {
  chiusuraDel,
  isoGiorno,
  marketForDate,
  minutiAllaChiusura,
  prossimaTappa,
  statusAt,
  type Status,
} from "@/lib/market";
import { useRomeNow } from "@/lib/useRomeNow";

export const dataEstesa = (d: Date) =>
  new Intl.DateTimeFormat("it-IT", { weekday: "long", day: "numeric", month: "long" }).format(d);
/** "07:00" -> "7", "07:30" -> "7:30" */
export const oraBreve = (hhmm: string) => hhmm.replace(/^0/, "").replace(":00", "");

/** Cosa fa il furgone oggi e se in questo momento è aperto. Dopo le 13 il paese del giorno resta. */
export function useTodayStop() {
  const now = useRomeNow();
  if (!now) return null;
  const special = SPECIAL_STOPS.find((s) => s.date === isoGiorno(now));
  const market: Market | null = marketForDate(now);
  // festa: il furgone resta fermo (una tappa speciale nello stesso giorno ha la precedenza)
  const closure = special ? undefined : chiusuraDel(now);
  // Orario: quello del mercato; per le tappe speciali solo se indicato (la domenica altrimenti non diciamo aperti/chiusi).
  const hours = special
    ? special.start && special.end
      ? { start: special.start, end: special.end }
      : null
    : market
      ? MARKET_HOURS
      : null;
  const status: Status | null = hours ? statusAt(now, hours.start, hours.end) : null;
  return {
    today: now,
    special,
    market,
    closure,
    hours,
    status,
    /** minuti che mancano alla chiusura, solo mentre siamo aperti */
    mancano: status === "aperto" && hours ? minutiAllaChiusura(now, hours.end) : null,
    next: prossimaTappa(now),
    town: special?.town ?? market?.town ?? null,
    spot: special?.spot ?? market?.spot ?? null,
    coords: special?.lat && special?.lng ? { lat: special.lat, lng: special.lng } : market,
  };
}

/** Quando non c'è un paese: festa oppure domenica senza tappa. */
export const testoSenzaPaese = (closure?: { reason: string }) =>
  closure ? `Oggi chiusi: ${closure.reason}` : "Domenica: tappa speciale";

export type Tappa = NonNullable<ReturnType<typeof useTodayStop>>;

/** Testo breve dello stato, per barre ed etichette. */
export function statusLabel(status: Status | null, hours?: { start: string; end: string } | null) {
  if (status === "aperto") return "Aperti ora";
  if (status === "chiuso") return "Chiuso";
  if (status === "prima") return `Apriamo alle ${oraBreve(hours?.start ?? MARKET_HOURS.start)}`;
  return "";
}
