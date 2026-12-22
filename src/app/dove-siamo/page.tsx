import type { Metadata } from "next";
import Link from "next/link";
import clsx from "clsx";
import { linkTesto, pagina } from "@/components/ui/pulsanti";
import { MARKETS, MARKET_HOURS, PROVINCIA, nomeComune } from "@/data/markets";
import { WhereWeAre } from "@/components/sections/WhereWeAre";

export const metadata: Metadata = {
  title: { absolute: "Mercati settimanali in provincia di Bari: dove siamo oggi" },
  description: `Il furgone di abbigliamento uomo, dalle ${MARKET_HOURS.from} alle ${MARKET_HOURS.to}: ${MARKETS.map((m) => `${m.dayName.slice(0, 3).toLowerCase()} ${m.town}`).join(", ")}.`,
};

export default function DoveSiamoPage() {
  return (
    <main className={clsx(pagina, "pt-6 md:pt-10")}>
      <h1 className="titolo mb-5 text-[2.1rem] sm:text-6xl md:mb-8">Un mercato diverso ogni giorno</h1>
      <WhereWeAre />
      <section className="mt-14 max-w-3xl md:mt-20" aria-labelledby="giro">
        <h2 id="giro" className="titolo text-[1.7rem] sm:text-4xl">
          Il giro del furgone
        </h2>
        <p className="mt-3 text-lg leading-relaxed text-bianco/85">
          Il furgone di Mastrosimini Street Shop, abbigliamento uomo nuovo, è in un mercato diverso ogni giorno in{" "}
          {PROVINCIA.nome}, dalle {MARKET_HOURS.from} alle {MARKET_HOURS.to}:{" "}
          {MARKETS.map((m, i) => (
            <span key={m.slug}>
              {m.dayName.toLowerCase()}{" "}
              <Link href={`/dove-siamo/${m.slug}/`} className={linkTesto}>
                {nomeComune(m)}
              </Link>
              {i < MARKETS.length - 2 ? ", " : i === MARKETS.length - 2 ? " e " : ""}
            </span>
          ))}
          . La domenica ci sono tappe speciali. Hai dubbi? Guarda le{" "}
          <Link href="/contatti/" className={linkTesto}>
            domande frequenti
          </Link>
          .
        </p>
      </section>
    </main>
  );
}
