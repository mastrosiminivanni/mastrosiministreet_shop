import type { Metadata } from "next";
import Link from "next/link";
import clsx from "clsx";
import { Cartello } from "@/components/ui/Cartello";
import { pagina, pulsante } from "@/components/ui/pulsanti";

export const metadata: Metadata = { title: "Pagina non trovata", robots: { index: false } };

/** Ci arriva soprattutto chi apre da Google un capo già venduto e tolto dal pannello. */
export default function NotFound() {
  return (
    <main className={clsx(pagina, "pb-8 pt-14 md:pt-24")}>
      <div aria-hidden="true">
        <Cartello nome="Già andato" finito className="text-[1.9rem] sm:text-5xl" />
      </div>
      <h1 className="titolo mt-6 text-[2.1rem] sm:text-6xl">Questa pagina non c&apos;è più</h1>
      <p className="mt-4 max-w-2xl text-lg text-bianco/85">
        Se cercavi un capo, probabilmente è già andato. Guarda cosa c&apos;è adesso nel furgone o vieni a trovarci al
        mercato.
      </p>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <Link href="/shop/" className={pulsante.pieno}>
          Guarda i capi
        </Link>
        <Link href="/dove-siamo/" className={pulsante.linea}>
          Dove siamo
        </Link>
      </div>
    </main>
  );
}
