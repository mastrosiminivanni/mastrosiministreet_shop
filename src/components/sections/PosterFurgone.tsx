import { asset } from "@/lib/asset";

const LARGO = "(min-width: 1024px) and (min-aspect-ratio: 11/10)";

/**
 * Immagine di partenza: uno scatto del furgone 3D vero, senza sfondo (scripts/genera-poster.mjs). Ce n'è una per tema:
 * il CSS mostra quella giusta in base a `data-theme`, che la pagina imposta prima del primo disegno, e la fa sparire
 * quando la scena 3D è pronta (`data-pronto` su .palco). Posizione e misura combaciano con la scena.
 *
 * Si scarica una sola immagine: quella del tema del telefono parte subito (`preload`), e siccome le <img> sono "lazy" quella
 * nascosta non parte affatto. Se il tema è stato cambiato a mano, quella giusta arriva appena la pagina si dispone.
 */
export function PosterFurgone({ chiaro = false }: { chiaro?: boolean }) {
  const suffisso = chiaro ? "-chiaro" : "";
  const largo = asset(`/brand/poster-desktop${suffisso}.webp`);
  const stretto = asset(`/brand/poster-mobile${suffisso}.webp`);
  const tema = `(prefers-color-scheme: ${chiaro ? "light" : "dark"})`;
  return (
    <>
      <link
        rel="preload"
        as="image"
        href={largo}
        media={`${tema} and ${LARGO}`}
        fetchPriority="high"
      />
      <link
        rel="preload"
        as="image"
        href={stretto}
        media={`${tema} and (not (${LARGO}))`}
        fetchPriority="high"
      />
      <picture className={`palco-poster ${chiaro ? "solo-chiaro" : "solo-scuro"}`}>
        <source media={LARGO} srcSet={largo} />
        <img
          src={stretto}
          alt={chiaro ? "" : "Il furgone di Mastrosimini Street Shop: nero e oro"}
          aria-hidden={chiaro ? true : undefined}
          loading="lazy"
          fetchPriority="high"
          className="h-full w-full object-cover"
        />
      </picture>
    </>
  );
}
