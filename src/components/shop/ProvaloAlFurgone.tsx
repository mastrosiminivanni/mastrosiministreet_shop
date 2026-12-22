"use client";

import Link from "next/link";
import { Van } from "@phosphor-icons/react";
import { linkTesto } from "@/components/ui/pulsanti";
import { oraBreve, useTodayStop } from "@/lib/useTodayStop";

/** Nella scheda del capo: dove lo si può provare, oggi o alla prossima tappa. */
export function ProvaloAlFurgone() {
  const stop = useTodayStop();
  let dove = "Un mercato diverso ogni giorno, dal lunedì al sabato.";
  if (stop) {
    const aperto = stop.town && (stop.status === "aperto" || stop.status === "prima") && stop.hours;
    if (aperto)
      dove = `Oggi siamo a ${stop.town}, ${stop.spot}, fino alle ${oraBreve(stop.hours!.end)}.`;
    else
      dove = `${stop.next.breve === "Domani" ? "Domani" : `${stop.next.breve}${stop.next.quando.replace(/^\S+/, "")}`} siamo a ${stop.next.town}${stop.next.start ? `, dalle ${oraBreve(stop.next.start)}` : ""}.`;
  }
  return (
    <div className="flex gap-4 border-y border-white/15 py-4">
      <Van size={32} className="shrink-0 text-oro" aria-hidden="true" />
      <p className="min-h-12 leading-snug">
        <strong>Provalo al furgone.</strong> {dove}{" "}
        <Link href="/dove-siamo" className={`${linkTesto} whitespace-nowrap`}>
          Dove siamo
        </Link>
      </p>
    </div>
  );
}
