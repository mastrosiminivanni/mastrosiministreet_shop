/**
 * Tappe speciali (di solito la domenica), annunciate su Instagram.
 * Aggiungi qui una voce per ogni tappa: appare in /dove-siamo e nel calendario .ics.
 */
export type SpecialStop = {
  /** yyyy-mm-dd */
  date: string;
  town: string;
  spot?: string;
  lat?: number;
  lng?: number;
  note?: string;
  /** Orario "HH:MM". Se manca, il sito non dice né "aperti" né "chiuso" per quella tappa. */
  start?: string;
  end?: string;
};

export const SPECIAL_STOPS: SpecialStop[] = [
  { date: "2026-10-18", town: "Putignano", spot: "Via Estramurale a Mezzogiorno", lat: 40.84814, lng: 17.12242, start: "07:00", end: "13:00" },
  { date: "2026-12-20", town: "Conversano", spot: "Via Padre Michele Accolti Gil, vicino al campo sportivo", lat: 40.964, lng: 17.108, note: "Domenica prima di Natale", start: "07:00", end: "13:00" },
];
