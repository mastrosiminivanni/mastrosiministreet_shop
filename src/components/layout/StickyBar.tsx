"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { InstagramLogo, MapPin } from "@phosphor-icons/react";
import { CTA_INSTAGRAM, INSTAGRAM_DM_URL } from "@/data/markets";
import { PuntoAperto } from "@/components/sections/CartelloOggi";
import { oraBreve, useTodayStop, type Tappa } from "@/lib/useTodayStop";

function testo(stop: Tappa | null): [string, string] {
  if (!stop) return ["Dove siamo oggi", "Paese, orario e mappa"];
  const poi = `${stop.next.breve} ${stop.next.town}`;
  if (stop.closure) return ["Oggi chiusi", poi];
  if (!stop.town) return ["Tappa speciale", "Guarda le storie"];
  if (stop.status === "chiuso") return [poi, "Per oggi abbiamo finito"];
  if (stop.status === "aperto")
    return [`Oggi a ${stop.town}`, `Aperti fino alle ${oraBreve(stop.hours!.end)}`];
  if (stop.status === "prima")
    return [`Oggi a ${stop.town}`, `Apriamo alle ${oraBreve(stop.hours!.start)}`];
  return [`Oggi a ${stop.town}`, stop.spot ?? ""];
}

/** Barra fissa in basso, solo su telefono: dove siamo oggi e contatto Instagram sempre a portata di pollice. */
export function StickyBar() {
  const stop = useTodayStop();
  const pathname = usePathname();
  // Nel pannello riservato la barra coprirebbe il modulo; nella scheda di un capo c'è la sua, con prezzo e "Tienilo da parte".
  if (/^\/(admin|banco|tessera)(\/|$)/.test(pathname) || /^\/shop\/[^/]+/.test(pathname)) return null;
  const [sopra, sotto] = testo(stop);
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-white/15 bg-nero/95 backdrop-blur md:hidden">
      <div className="flex gap-2 px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
        <Link
          href="/dove-siamo"
          className="flex min-h-12 min-w-0 flex-1 items-center gap-2.5 rounded-tag px-1"
        >
          <MapPin weight="fill" size={26} aria-hidden="true" className="shrink-0 text-oro" />
          <span className="min-w-0 leading-tight">
            <span className="block truncate text-[0.95rem] font-bold">{sopra}</span>
            <span className="flex items-center gap-1.5 text-[0.8rem] text-bianco/80">
              {stop?.status === "aperto" && <PuntoAperto />}
              <span className="truncate">{sotto}</span>
            </span>
          </span>
        </Link>
        <a
          href={INSTAGRAM_DM_URL}
          rel="noopener"
          aria-label={CTA_INSTAGRAM}
          className="flex min-h-12 shrink-0 items-center gap-2 rounded-tag bg-lamina px-4 text-[0.95rem] font-bold text-inchiostro"
        >
          <InstagramLogo size={22} weight="bold" aria-hidden="true" />
          <span className="max-[379px]:sr-only">Scrivici</span>
        </a>
      </div>
    </div>
  );
}
