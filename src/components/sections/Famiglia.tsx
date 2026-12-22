import Image from "next/image";
import Link from "next/link";
import clsx from "clsx";
import { asset } from "@/lib/asset";
import { pagina, pulsante } from "@/components/ui/pulsanti";

/** Chi c'è dietro al banco: la foto vera vale più di qualunque frase sulla fiducia. */
export function Famiglia() {
  return (
    <section
      aria-labelledby="famiglia"
      className={clsx(
        pagina,
        "grid gap-6 py-12 md:grid-cols-[3fr_2fr] md:items-center md:gap-12 md:pb-4 md:pt-20",
      )}
    >
      <div className="relative aspect-[4/3] overflow-hidden rounded-tag md:aspect-[3/2]">
        <Image
          src={asset("/foto/banco.webp")}
          alt="Gianfranco e Vanni dietro il banco del mercato"
          fill
          sizes="(max-width: 768px) 100vw, 60vw"
          className="object-cover object-[50%_66%]"
        />
      </div>
      <div>
        <h2 id="famiglia" className="titolo text-[1.7rem] sm:text-5xl">
          Tre generazioni di mercato
        </h2>
        <p className="mt-3 text-lg leading-snug text-bianco/85">
          Dietro il banco ci siamo noi, Gianfranco e Vanni. In famiglia il mercato lo facciamo da
          più di 70 anni.
        </p>
        <Link href="/chi-siamo" className={clsx(pulsante.linea, "mt-5 w-full sm:w-auto")}>
          Conosci la famiglia
        </Link>
      </div>
    </section>
  );
}
