import Image from "next/image";
import Link from "next/link";
import clsx from "clsx";
import { InstagramLogo } from "@phosphor-icons/react/dist/ssr";
import { AZIENDA, dato } from "@/data/azienda";
import { INSTAGRAM_URL, MARKETS, PROVINCIA, nomeComune } from "@/data/markets";
import { asset } from "@/lib/asset";
import { getVintedUrl } from "@/lib/catalog";
import { pagina, pulsante } from "@/components/ui/pulsanti";

const voce = "inline-block py-1.5 hover:text-oro hover:underline underline-offset-4";

export async function Footer() {
  const vinted = await getVintedUrl();
  return (
    <footer className="mt-12 border-t border-white/15 md:mt-20">
      {/* chi arriva in fondo è interessato: l'azione che serve è seguirci, così rivede i prossimi arrivi */}
      <div className="border-b border-white/15">
        <div
          className={clsx(
            pagina,
            "flex flex-col gap-5 py-10 md:flex-row md:items-center md:justify-between md:py-14",
          )}
        >
          <p className="titolo max-w-2xl text-[1.7rem] sm:text-4xl">
            Seguici per non perdere i prossimi arrivi
          </p>
          <a href={INSTAGRAM_URL} rel="noopener" className={clsx(pulsante.pieno, "shrink-0")}>
            <InstagramLogo size={24} weight="bold" aria-hidden="true" />
            @mastrosiministreet_shop
          </a>
        </div>
      </div>

      <div
        className={clsx(
          pagina,
          "grid gap-8 py-10 text-[0.95rem] text-bianco/80 sm:grid-cols-2 md:grid-cols-[2fr_2fr_1fr_1fr]",
        )}
      >
        <div className="flex items-start gap-4 sm:col-span-2 md:col-span-1">
          <Image
            src={asset("/brand/logo-96.webp")}
            alt=""
            width={64}
            height={64}
            className="rounded-full"
          />
          <div>
            <p className="font-bold text-bianco">Mastrosimini Street Shop</p>
            <p>Un mercato diverso ogni giorno.</p>
          </div>
        </div>
        <div>
          <p className="font-bold text-bianco">
            Abbigliamento uomo ai mercati della {PROVINCIA.nome}
          </p>
          <ul className="mt-2 grid grid-cols-2 gap-x-4">
            {MARKETS.map((m) => (
              <li key={m.slug}>
                <Link href={`/dove-siamo/${m.slug}/`} className={voce}>
                  {nomeComune(m)}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="font-bold text-bianco">Contatti</p>
          <ul className="mt-2">
            <li>
              <Link href="/contatti" className={voce}>
                Contatti e FAQ
              </Link>
            </li>
            <li>
              <a href={vinted} className={voce} rel="noopener noreferrer" target="_blank">
                Il nostro profilo Vinted
              </a>
            </li>
          </ul>
        </div>
        <div>
          <p className="font-bold text-bianco">Informative</p>
          <ul className="mt-2">
            <li>
              <Link href="/legal/privacy" className={voce}>
                Privacy
              </Link>
            </li>
            <li>
              <Link href="/legal/cookie" className={voce}>
                Cookie
              </Link>
            </li>
            <li>
              <Link href="/legal/note-legali" className={voce}>
                Note legali
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className={clsx(pagina, "grid gap-3 pb-10 text-xs leading-relaxed text-bianco/70")}>
        {dato(AZIENDA.ragioneSociale) && (
          <p>
            © {new Date().getFullYear()} {AZIENDA.ragioneSociale}
            {dato(AZIENDA.partitaIva) && `, P.IVA ${AZIENDA.partitaIva}`}
            {dato(AZIENDA.sedeLegale) && `, ${AZIENDA.sedeLegale}`}
          </p>
        )}
        <p>
          Modello 3D del furgone: &quot;Mercedes-Benz Sprinter&quot; di{" "}
          <a
            href="https://sketchfab.com/3d-models/mercedes-benz-sprinter-152f62800be34652af0545487129ca2e"
            rel="noopener"
            className="underline hover:text-oro"
          >
            Savelliy 07
          </a>
          , licenza{" "}
          <a
            href="https://creativecommons.org/licenses/by/4.0/"
            rel="noopener"
            className="underline hover:text-oro"
          >
            CC BY 4.0
          </a>
          . Adattato: livrea Mastrosimini, marchi del costruttore rimossi, ruote separate.
        </p>
      </div>
    </footer>
  );
}
