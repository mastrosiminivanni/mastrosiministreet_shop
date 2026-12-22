"use client";

import Link from "next/link";
import clsx from "clsx";
import { Cartello } from "@/components/ui/Cartello";
import {
  oraBreve,
  statusLabel,
  testoSenzaPaese,
  useTodayStop,
  type Tappa,
} from "@/lib/useTodayStop";

function testi(stop: Tappa | null) {
  if (!stop) return { nome: "Dove siamo", sotto: "", finito: false, voce: "Dove siamo oggi" };
  const { town, status, hours, next, closure } = stop;
  const poi = `${next.breve} ${next.town}`;
  if (closure)
    return {
      nome: "Oggi chiusi",
      sotto: poi,
      finito: false,
      voce: `${testoSenzaPaese(closure)}. ${poi}`,
    };
  if (!town)
    return {
      nome: "Tappa speciale",
      sotto: "Guarda le storie",
      finito: false,
      voce: testoSenzaPaese(),
    };
  const stato = statusLabel(status, hours);
  const sotto =
    status === "aperto" && hours
      ? `Aperti fino alle ${oraBreve(hours.end)}`
      : status === "chiuso"
        ? poi
        : status === "prima"
          ? `Oggi dalle ${oraBreve(hours!.start)}`
          : "Siamo qui oggi";
  return {
    nome: town,
    sotto,
    finito: status === "chiuso",
    voce: `Oggi: ${town}${stato ? `, ${stato.toLowerCase()}` : ""}`,
  };
}

const posto =
  "cartello-oggi absolute right-4 top-2 sm:right-[12%] sm:top-[8%] largo:right-[7%] largo:top-0";
/** I nomi lunghi (Castellana Grotte) restano su una riga: su due l'orario sotto finirebbe dietro il furgone. */
const misura = (nome: string) =>
  clsx(
    "whitespace-nowrap",
    nome.length > 12 ? "text-[1.15rem] sm:text-[1.7rem]" : "text-[1.45rem] sm:text-[2.2rem]",
  );

/**
 * Il cartello del paese di oggi, piantato a bordo strada DIETRO il furgone (la scena 3D è trasparente).
 * Quello che si vede è decorativo; sopra c'è il link vero, con il testo per chi usa la voce o la tastiera.
 */
export function CartelloOggi({ parte }: { parte: "figura" | "link" }) {
  const stop = useTodayStop();
  const { nome, sotto, finito, voce } = testi(stop);
  const contenuto = (
    <>
      <Cartello nome={nome} finito={finito} className={misura(nome)} />
      <span className="mt-1.5 flex items-center gap-1.5 rounded-full bg-nero px-2.5 py-1 text-xs font-semibold sm:text-sm">
        {stop?.status === "aperto" && <PuntoAperto />}
        {sotto || "\u00a0"}
      </span>
    </>
  );
  if (parte === "link")
    return (
      <Link
        href="/dove-siamo"
        aria-label={voce}
        className={clsx(posto, "z-20 flex flex-col items-center rounded-tag")}
      >
        <span className="invisible flex flex-col items-center" aria-hidden="true">
          {contenuto}
        </span>
      </Link>
    );
  return (
    <div
      aria-hidden="true"
      className={clsx(
        posto,
        "isolate flex flex-col items-center transition-opacity duration-300",
        stop ? "opacity-100" : "opacity-0",
      )}
    >
      <span className="pali" />
      {contenuto}
    </div>
  );
}

/** Pallino "aperti ora": pulsa solo quando siamo davvero al banco. */
export function PuntoAperto({ className = "bg-lamina" }: { className?: string }) {
  return (
    <span className="relative flex h-2.5 w-2.5 shrink-0" aria-hidden="true">
      <span
        className={clsx(
          "absolute inline-flex h-full w-full animate-ping rounded-full opacity-60",
          className,
        )}
      />
      <span className={clsx("relative inline-flex h-2.5 w-2.5 rounded-full", className)} />
    </span>
  );
}
