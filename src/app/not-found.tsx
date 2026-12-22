import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Pagina non trovata", robots: { index: false } };

/** Ci arriva soprattutto chi apre da Google un capo già venduto e tolto dal pannello. */
export default function NotFound() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-16">
      <h1 className="titolo text-4xl sm:text-6xl">Questa pagina non c&apos;è più</h1>
      <p className="mt-4 text-lg text-bianco/85">
        Se cercavi un capo, probabilmente è già andato. Guarda cosa c&apos;è adesso nel furgone o vieni a trovarci al
        mercato.
      </p>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <Link
          href="/shop/"
          className="rounded-tag bg-oro px-6 py-4 text-center text-sm font-extrabold uppercase tracking-wide text-tinta hover:brightness-110"
        >
          Guarda i capi
        </Link>
        <Link
          href="/dove-siamo/"
          className="rounded-tag border-2 border-oro px-6 py-4 text-center text-sm font-extrabold uppercase tracking-wide text-oro hover:bg-oro hover:text-tinta"
        >
          Dove siamo
        </Link>
      </div>
    </main>
  );
}
