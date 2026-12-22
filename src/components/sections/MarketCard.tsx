"use client";

import Link from "next/link";
import { MARKETS, mapsUrl } from "@/data/markets";
import { Cartello } from "@/components/ui/Cartello";
import { linkTesto } from "@/components/ui/pulsanti";

export function MarketCard({ i }: { i: number }) {
  const m = MARKETS[i];
  return (
    <div>
      <h3>
        <Cartello nome={m.town} className="text-[1.7rem] md:text-[1.95rem]" />
      </h3>
      <p className="mt-3 text-lg font-bold leading-tight">
        {m.dayName}, {m.hours}
      </p>
      <p className="mt-1 leading-snug text-bianco/80 md:min-h-12">{m.spot}</p>
      <p className="mt-2 flex flex-wrap gap-x-5">
        <Link href={`/dove-siamo/${m.slug}/`} className={`${linkTesto} py-2`}>
          Abbigliamento uomo a {m.town}
        </Link>
        <a href={mapsUrl(m)} rel="noopener" className={`${linkTesto} py-2`}>
          Indicazioni
        </a>
      </p>
    </div>
  );
}

/** Altezza della sezione animata: uguale per segnaposto e versione completa, così la pagina non salta. */
export const ALTEZZA_GIRO = `${100 + (MARKETS.length - 1) * 38}svh`;

/** Zona visibile della sezione: lo schermo meno la testata e, su telefono, la barra in basso. */
export const SCHERMO_GIRO =
  "sticky top-14 flex h-[calc(100svh-3.5rem-4rem)] flex-col overflow-hidden md:h-[calc(100svh-3.5rem)]";

export function TitoloGiro() {
  return (
    <h2 className="titolo mx-auto w-full max-w-6xl px-4 pt-6 text-[1.7rem] sm:px-6 sm:text-5xl md:pt-10">
      Il giro della settimana
    </h2>
  );
}
