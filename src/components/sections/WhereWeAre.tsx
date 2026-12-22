"use client";

import dynamic from "next/dynamic";
import { useRef, useState } from "react";
import clsx from "clsx";
import { linkTesto, pulsante } from "@/components/ui/pulsanti";
import { WheelLoader } from "@/components/3d/WheelLoader";
import { MARKETS, MARKET_HOURS, SUNDAY_NOTE, mapsUrl } from "@/data/markets";
import { SPECIAL_STOPS } from "@/data/special-stops";
import { asset } from "@/lib/asset";
import { downloadCalendarImage } from "@/lib/calendarImage";
import { chiusureDa, giornoLeggibile, isoGiorno } from "@/lib/market";
import { useTodayStop } from "@/lib/useTodayStop";
import { OggiAlFurgone } from "./OggiAlFurgone";

const MarketMap = dynamic(() => import("@/components/map/MarketMap"), {
  ssr: false,
  loading: () => (
    <div className="h-[360px] sm:h-[520px]">
      <WheelLoader label="Carico la mappa…" />
    </div>
  ),
});

/** Pagina "Dove siamo": mercato di oggi, calendario settimanale, mappa, salva/condividi. */
export function WhereWeAre() {
  const stop = useTodayStop();
  const oggi = stop?.market?.slug;
  const [picked, setPicked] = useState("");
  const mappa = useRef<HTMLDivElement>(null);
  const elenco = useRef<HTMLOListElement>(null);
  const selected =
    picked || oggi || MARKETS.find((x) => x.town === stop?.next.town)?.slug || MARKETS[0].slug;
  const m = MARKETS.find((x) => x.slug === selected)!;

  const shareText = [
    "Il furgone di Mastrosimini Street Shop: un mercato diverso ogni giorno.",
    ...MARKETS.map((x) => `${x.dayName}: ${x.town}`),
    SUNDAY_NOTE,
  ].join("\n");

  /** Se la mappa non si vede (su telefono sta sotto l'elenco) la pagina scorre fin lì; a riposo dei movimenti resta ferma. */
  const scorriA = (el: HTMLElement | null, soloSeNonVisibile: boolean) => {
    if (!el) return;
    const r = el.getBoundingClientRect();
    const visibile = r.top >= 56 && r.bottom <= window.innerHeight;
    if (soloSeNonVisibile && visibile) return;
    el.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      block: "start",
    });
  };
  const scegli = (slug: string) => {
    setPicked(slug);
    // aspetta il disegno del paese scelto, poi scorre alla mappa
    requestAnimationFrame(() => scorriA(mappa.current, true));
  };

  const upcoming = stop ? SPECIAL_STOPS.filter((s) => s.date >= isoGiorno(stop.today)) : [];
  const chiusure = stop ? chiusureDa(stop.today) : [];

  return (
    <div>
      <section
        aria-labelledby="oggi-titolo"
        className="-mx-4 bg-lamina px-4 py-7 text-inchiostro sm:mx-0 sm:rounded-tag sm:p-10"
      >
        <OggiAlFurgone />
      </section>

      {(upcoming.length > 0 || chiusure.length > 0) && (
        <ul className="mt-6 divide-y divide-white/15 border-y border-white/15 text-lg">
          {upcoming.map((s) => (
            <li key={s.date} className="py-3">
              <strong>Tappa speciale</strong> {giornoLeggibile(s.date)}: {s.town}
              {s.spot ? `, ${s.spot}` : ""}
            </li>
          ))}
          {chiusure.length > 0 && (
            <li className="py-3">
              <strong>Giorni di chiusura:</strong>{" "}
              {chiusure.map((c) => `${giornoLeggibile(c.date)} (${c.reason})`).join(", ")}.
            </li>
          )}
        </ul>
      )}

      <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-12">
        <div>
          <h2 className="titolo text-[1.7rem] sm:text-4xl">Tutta la settimana</h2>
          <p className="mt-2 text-bianco/80">
            Dalle {MARKET_HOURS.from} alle {MARKET_HOURS.to}. Tocca un paese per vederlo sulla
            mappa.
          </p>
          <ol
            ref={elenco}
            className="mt-4 scroll-mt-20 border-t border-white/15"
            aria-label="Calendario settimanale"
          >
            {MARKETS.map((x) => {
              const active = x.slug === selected;
              return (
                <li key={x.slug} className="border-b border-white/15">
                  <button
                    type="button"
                    onClick={() => scegli(x.slug)}
                    aria-pressed={active}
                    className={clsx(
                      "flex w-full items-start gap-3 border-l-4 py-3 pl-3 pr-2 text-left transition-colors",
                      active ? "border-lamina bg-banco" : "border-transparent hover:bg-banco",
                    )}
                  >
                    <span className="w-24 shrink-0 pt-0.5 text-bianco/80">{x.dayName}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-xl font-bold leading-tight">{x.town}</span>
                      <span className="mt-1 block text-[0.95rem] leading-snug text-bianco/80">
                        {x.spot}
                      </span>
                    </span>
                    {x.slug === oggi && (
                      <span className="rounded-full bg-lamina px-3 py-1 text-sm font-bold text-inchiostro">
                        Oggi
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ol>
          <p className="mt-3 text-bianco/80">{SUNDAY_NOTE}</p>
        </div>

        <div ref={mappa} id="mappa" className="scroll-mt-20 lg:sticky lg:top-20 lg:self-start">
          <MarketMap selected={selected} onSelect={setPicked} />
          <p className="mt-3 leading-snug">
            <strong>
              {m.dayName}, {m.town}
            </strong>
            : {m.spot}.{" "}
            <a href={mapsUrl(m)} rel="noopener" className={linkTesto}>
              Apri in Google Maps
            </a>
          </p>
          <p className="mt-1 text-[0.95rem] text-bianco/80">
            Posizione indicativa: il punto esatto è quello delle storie su Instagram.
          </p>
          <button
            type="button"
            onClick={() => scorriA(elenco.current, false)}
            className={clsx(pulsante.linea, "mt-4 w-full lg:hidden")}
          >
            ↑ Torna ai giorni
          </button>
        </div>
      </div>

      <section className="mt-14 md:mt-20" aria-labelledby="salva">
        <h2 id="salva" className="titolo text-[1.7rem] sm:text-4xl">
          Tieni il furgone con te
        </h2>
        <p className="mt-2 text-lg text-bianco/85">
          Con il calendario sul telefono sai sempre in che paese siamo.
        </p>
        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <a href={asset("/calendario.ics")} download className={pulsante.pieno}>
            Aggiungi al calendario
          </a>
          <button type="button" onClick={downloadCalendarImage} className={pulsante.linea}>
            Salva come immagine
          </button>
          <a
            href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
            rel="noopener"
            className={pulsante.linea}
          >
            Condividi su WhatsApp
          </a>
        </div>
      </section>
    </div>
  );
}
