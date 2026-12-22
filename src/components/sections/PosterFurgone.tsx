import { asset } from "@/lib/asset";

/**
 * Immagine di partenza: uno scatto del furgone 3D vero, senza sfondo (scripts/genera-poster.mjs). Ce n'è una per tema:
 * il CSS mostra quella giusta in base a `data-theme`, che la pagina imposta prima del primo disegno, e la fa sparire
 * quando la scena 3D è pronta (`data-pronto` su .palco). Posizione e misura combaciano con la scena.
 */
export function PosterFurgone({ chiaro = false }: { chiaro?: boolean }) {
  const suffisso = chiaro ? "-chiaro" : "";
  return (
    <picture className={`palco-poster ${chiaro ? "solo-chiaro" : "solo-scuro"}`}>
      <source
        media="(min-width: 1024px) and (min-aspect-ratio: 11/10)"
        srcSet={asset(`/brand/poster-desktop${suffisso}.webp`)}
      />
      <img
        src={asset(`/brand/poster-mobile${suffisso}.webp`)}
        alt={chiaro ? "" : "Il furgone di Mastrosimini Street Shop: nero e oro"}
        aria-hidden={chiaro ? true : undefined}
        fetchPriority="high"
        className="h-full w-full object-cover"
      />
    </picture>
  );
}
