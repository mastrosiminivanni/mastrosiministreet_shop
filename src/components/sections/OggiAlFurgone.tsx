"use client";

import Link from "next/link";
import clsx from "clsx";
import { INSTAGRAM_URL, mapsUrl } from "@/data/markets";
import { Cartello } from "@/components/ui/Cartello";
import { pulsante } from "@/components/ui/pulsanti";
import { dataEstesa, oraBreve, statusLabel, useTodayStop } from "@/lib/useTodayStop";
import { PuntoAperto } from "./CartelloOggi";

/** 160 -> "2 ore e 40", 60 -> "un'ora", 25 -> "25 minuti" */
export function durata(minuti: number) {
  const h = Math.floor(minuti / 60);
  const m = minuti % 60;
  if (h === 0) return m === 1 ? "un minuto" : `${m} minuti`;
  return `${h === 1 ? "un'ora" : `${h} ore`}${m ? ` e ${m}` : ""}`;
}

/**
 * "Oggi siamo a…" con il cartello del paese, il punto, l'orario e come arrivarci. Va sopra una fascia oro.
 * `settimana`: anche il pulsante verso "Dove siamo" (in quella pagina non serve, ci siamo già).
 */
export function OggiAlFurgone({ settimana = false }: { settimana?: boolean }) {
  const stop = useTodayStop();
  const chiuso = stop?.status === "chiuso";
  const senzaPaese = Boolean(stop && !stop.town);

  const intro = !stop
    ? "Oggi siamo a"
    : stop.closure
      ? "Oggi chiusi:"
      : senzaPaese
        ? "Domenica"
        : chiuso
          ? "Oggi eravamo a"
          : "Oggi siamo a";
  const nome = !stop ? "…" : stop.closure ? stop.closure.reason : (stop.town ?? "Tappa speciale");

  const dove = !stop
    ? ""
    : stop.closure
      ? "Oggi il furgone è fermo."
      : senzaPaese
        ? "La tappa di oggi la annunciamo nelle storie di Instagram."
        : chiuso
          ? "Per oggi è finita:"
          : `${stop.spot}${stop.hours ? `, dalle ${oraBreve(stop.hours.start)} alle ${oraBreve(stop.hours.end)}` : ""}.`;
  // dopo la chiusura, di domenica e nelle feste: quando ci rivediamo
  const orario = stop?.next.start ? `, dalle ${oraBreve(stop.next.start)}` : "";
  let poi = "";
  if (stop && chiuso) poi = `ci vediamo ${stop.next.quando} a ${stop.next.town}${orario}.`;
  else if (stop?.closure) poi = `Ci vediamo ${stop.next.quando} a ${stop.next.town}${orario}.`;
  else if (stop && senzaPaese) poi = `E ${stop.next.quando} siamo a ${stop.next.town}${orario}.`;
  else if (stop?.mancano) poi = `Restiamo ancora ${durata(stop.mancano)}.`;

  return (
    <div className={clsx(!settimana && "md:grid md:grid-cols-[3fr_2fr] md:items-end md:gap-12")}>
      <div>
        <p className="flex min-h-6 items-center gap-2 font-semibold">
          {stop?.status === "aperto" && <PuntoAperto className="bg-inchiostro" />}
          {stop && (
            <span>
              {stop.status ? `${statusLabel(stop.status, stop.hours)}, ` : ""}
              {dataEstesa(stop.today)}
            </span>
          )}
        </p>
        <h2 id="oggi-titolo" aria-live="polite" className="mt-3">
          <span className="block text-2xl font-bold leading-tight sm:text-3xl">{intro} </span>
          <Cartello
            nome={nome}
            finito={chiuso}
            className="mt-2 max-w-full text-[min(10.9vw,3.8rem)] md:text-[clamp(2.5rem,5vw,4.3rem)]"
          />
        </h2>
      </div>
      <div>
        <p className="mt-5 min-h-14 max-w-xl text-lg font-semibold leading-snug sm:text-xl">
          {dove} {poi}
        </p>
        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          {stop && !senzaPaese && !chiuso && stop.coords && (
            <a href={mapsUrl(stop.coords)} rel="noopener" className={pulsante.scuro}>
              Portami al furgone
            </a>
          )}
          {stop && senzaPaese && !stop.closure && (
            <a href={INSTAGRAM_URL} rel="noopener" className={pulsante.scuro}>
              Guarda la storia su Instagram
            </a>
          )}
          {settimana && (
            <Link
              href="/dove-siamo"
              className={chiuso || stop?.closure ? pulsante.scuro : pulsante.lineaScura}
            >
              {chiuso && stop?.next.quando === "domani"
                ? "Dove siamo domani"
                : "Tutta la settimana"}
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
