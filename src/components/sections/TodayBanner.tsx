"use client";

import Link from "next/link";
import clsx from "clsx";
import { MARKETS } from "@/data/markets";
import { pagina } from "@/components/ui/pulsanti";
import { useTodayStop } from "@/lib/useTodayStop";
import { OggiAlFurgone } from "./OggiAlFurgone";

/** Fascia oro in home: dove siamo oggi e il resto della settimana. */
export function TodayBanner() {
  const oggi = useTodayStop()?.market?.slug;
  return (
    <section className="mt-12 bg-lamina text-inchiostro md:mt-20" aria-labelledby="oggi-titolo">
      <div
        className={clsx(
          pagina,
          "grid gap-10 py-10 md:grid-cols-[3fr_2fr] md:items-end md:gap-16 md:py-16",
        )}
      >
        <OggiAlFurgone settimana />

        {/* L'orario della settimana, come alla fermata: oggi è acceso */}
        <ol aria-label="Il giro della settimana" className="border-t-2 border-inchiostro">
          {MARKETS.map((m) => {
            const èOggi = m.slug === oggi;
            return (
              <li key={m.slug} className="border-b border-inchiostro/30">
                <Link
                  href={`/dove-siamo/${m.slug}/`}
                  aria-current={èOggi ? "date" : undefined}
                  className={clsx(
                    "flex min-h-12 items-center justify-between gap-3 px-2 py-2 font-semibold",
                    èOggi ? "bg-inchiostro text-crema" : "hover:bg-inchiostro/10",
                  )}
                >
                  <span className="w-28">{m.dayName}</span>
                  <span className="flex-1 font-bold">{m.town}</span>
                  {èOggi && <span className="text-sm">Oggi</span>}
                </Link>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
