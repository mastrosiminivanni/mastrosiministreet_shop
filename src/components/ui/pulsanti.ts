/** Stili dei pulsanti, uguali in tutto il sito. Un solo pulsante pieno per schermata: è l'azione principale. */
const base =
  "inline-flex min-h-[3.25rem] items-center justify-center gap-2 rounded-tag px-6 py-3 text-center text-base font-bold leading-tight transition-colors";

export const pulsante = {
  /** Azione principale: oro del brand, testo nero (nei due temi). */
  pieno: `${base} bg-lamina text-inchiostro hover:bg-crema`,
  /** Azione secondaria. */
  linea: `${base} border-2 border-white/25 text-bianco hover:border-oro hover:text-oro`,
  /** Sopra una fascia oro. */
  scuro: `${base} bg-inchiostro text-crema hover:bg-inchiostro/80`,
  /** Secondaria sopra una fascia oro. */
  lineaScura: `${base} border-2 border-inchiostro text-inchiostro hover:bg-inchiostro hover:text-crema`,
} as const;

/** Link di testo dentro un paragrafo o in fondo a una sezione. */
export const linkTesto =
  "font-semibold text-oro underline decoration-1 underline-offset-4 hover:decoration-2";

/** Larghezza e margini di pagina, gli stessi per testata, sezioni e fondo. */
export const pagina = "mx-auto w-full max-w-6xl px-4 sm:px-6";
