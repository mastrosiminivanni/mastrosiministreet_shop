/**
 * Giorni in cui il furgone resta fermo anche se ci sarebbe il mercato (feste).
 * Una riga per giorno: il sito dice "Oggi chiusi", il giorno esce dal calendario .ics e dai dati per Google. Passata la data la riga non fa più nulla.
 */
export type Closure = {
  /** yyyy-mm-dd */
  date: string;
  /** Si legge nel sito: "Oggi chiusi: Natale". */
  reason: string;
};

export const CLOSURES: Closure[] = [
  { date: "2026-12-25", reason: "Natale" },
  { date: "2027-01-01", reason: "Capodanno" },
];
