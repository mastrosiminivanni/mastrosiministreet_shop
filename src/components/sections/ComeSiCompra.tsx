import Link from "next/link";
import clsx from "clsx";
import { InstagramLogo, Tag, Van } from "@phosphor-icons/react/dist/ssr";
import { INSTAGRAM_DM_URL } from "@/data/markets";
import { getVintedUrl } from "@/lib/catalog";
import { linkTesto, pagina } from "@/components/ui/pulsanti";

/** Dal sito non si paga: qui si spiega, prima che uno cerchi il carrello, come si prende un capo. */
export async function ComeSiCompra() {
  const vinted = await getVintedUrl();
  const modi = [
    {
      icona: Van,
      titolo: "Al furgone",
      testo: "Vieni al mercato del giorno, lo provi e lo porti a casa.",
      link: (
        <Link href="/dove-siamo" className={linkTesto}>
          Guarda dove siamo
        </Link>
      ),
    },
    {
      icona: InstagramLogo,
      titolo: "Su Instagram",
      testo: "Scrivici il nome del capo: te lo teniamo da parte e lo ritiri al furgone.",
      link: (
        <a href={INSTAGRAM_DM_URL} rel="noopener" className={linkTesto}>
          Scrivici su Instagram
        </a>
      ),
    },
    {
      icona: Tag,
      titolo: "Su Vinted",
      testo: "Se vuoi riceverlo a casa: lì lo compri con la spedizione di Vinted.",
      link: (
        <a href={vinted} target="_blank" rel="noopener noreferrer" className={linkTesto}>
          Apri il profilo Vinted
        </a>
      ),
    },
  ];
  return (
    <section aria-labelledby="come" className={clsx(pagina, "py-12 md:py-20")}>
      <h2 id="come" className="titolo text-[1.7rem] sm:text-5xl">
        Come si compra
      </h2>
      <p className="mt-2 max-w-xl text-bianco/80">
        Qui vedi i capi e i prezzi. Per prenderli hai tre modi.
      </p>
      <ul className="mt-6 grid gap-7 md:mt-10 md:grid-cols-3 md:gap-10">
        {modi.map(({ icona: Icona, ...m }) => (
          <li key={m.titolo} className="flex gap-4 md:block">
            <Icona size={36} className="shrink-0 text-oro" aria-hidden="true" />
            <div>
              <h3 className="text-xl font-bold leading-tight md:mt-4">{m.titolo}</h3>
              <p className="mt-1 max-w-sm text-bianco/80">{m.testo}</p>
              <p className="mt-2">{m.link}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
