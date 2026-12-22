"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import clsx from "clsx";
import { Check, InstagramLogo, ShareNetwork } from "@phosphor-icons/react";
import { CTA_INSTAGRAM, INSTAGRAM_DM_URL } from "@/data/markets";
import { isSoldOut, type Product } from "@/data/products";
import { SITE_URL } from "@/data/site";
import { nonDisponibile, useCapiLive } from "@/lib/capiLive";
import { messaggioPrenotazione } from "@/lib/messaggio";
import { ordinaTaglie } from "@/lib/reparti";
import { linkTesto, pulsante } from "@/components/ui/pulsanti";
import { ProvaloAlFurgone } from "./ProvaloAlFurgone";

/** Quando il capo c'è in tutte le taglie, quelle tra cui scegliere per il messaggio. */
const TUTTE = ["S", "M", "L", "XL", "XXL"];

/**
 * Come si prende il capo: scegli la taglia, tocchi "Tienilo da parte" e si apre la chat Instagram con il messaggio già copiato.
 * Instagram non permette di precompilare il testo di un DM, quindi va incollato: qui si vede cosa è stato copiato.
 * Resta un normale link: senza JavaScript o con la copia bloccata apre comunque la chat.
 * Su telefono prezzo e pulsante stanno anche nella barra fissa in basso.
 */
export function PrendiCapo({
  product,
  vinted,
}: {
  product: Product;
  vinted: { href: string; etichetta: string; diretto: boolean };
}) {
  const live = useCapiLive();
  const venduto = isSoldOut(product) || nonDisponibile(live, product.id, product.daFile);
  const taglie = product.tutteLeTaglie ? TUTTE : ordinaTaglie(product.sizes);
  const scelta = useRef<HTMLFieldSetElement>(null);
  const [taglia, setTaglia] = useState(taglie.length === 1 ? taglie[0] : "");
  const [copiato, setCopiato] = useState<"no" | "si" | "bloccato">("no");
  const [condiviso, setCondiviso] = useState(false);
  const messaggio = messaggioPrenotazione(product, taglia);

  // Il clic si misura solo se l'utente ha accettato le statistiche (gtag e clarity esistono solo dopo il consenso).
  function tieniDaParte() {
    if (navigator.clipboard)
      navigator.clipboard.writeText(messaggio).then(
        () => setCopiato("si"),
        () => setCopiato("bloccato"),
      );
    else setCopiato("bloccato");
    window.gtag?.("event", "tieni_da_parte", { capo: product.title });
    window.clarity?.("event", "tieni_da_parte");
  }

  async function condividi() {
    const url = `${SITE_URL}/shop/${product.slug}/`;
    try {
      if (navigator.share)
        await navigator.share({
          title: product.title,
          text: `${product.title}, ${product.price}€`,
          url,
        });
      else {
        await navigator.clipboard.writeText(url);
        setCondiviso(true);
      }
    } catch {
      /* condivisione annullata */
    }
  }

  const barra =
    "fixed inset-x-0 bottom-0 z-40 flex items-center gap-4 border-t border-white/15 bg-nero/95 px-4 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur md:hidden";

  if (venduto)
    return (
      <>
        <p className="text-lg font-semibold">
          Venduto: ti è scappato! Al furgone la roba cambia spesso, guarda cosa c&apos;è adesso.
        </p>
        <Link href="/shop/" className={clsx(pulsante.pieno, "mt-4 max-md:hidden")}>
          Guarda gli altri capi
        </Link>
        <div className={barra}>
          <p className="font-bold">Venduto</p>
          <Link href="/shop/" className={clsx(pulsante.pieno, "flex-1 px-3")}>
            Guarda gli altri capi
          </Link>
        </div>
      </>
    );

  const linkChat = {
    href: INSTAGRAM_DM_URL,
    target: "_blank",
    rel: "noopener noreferrer",
    onClick: tieniDaParte,
  };

  return (
    <div>
      {taglie.length > 1 ? (
        <fieldset ref={scelta} className="scroll-mt-28">
          <legend className="font-bold">
            Che taglia ti serve?
            {product.tutteLeTaglie && (
              <span className="font-normal text-bianco/75"> Ci sono tutte.</span>
            )}
          </legend>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {taglie.map((t) => (
              <button
                key={t}
                type="button"
                aria-pressed={taglia === t}
                onClick={() => setTaglia(taglia === t ? "" : t)}
                className={clsx(
                  "min-h-12 min-w-14 rounded-tag border-2 px-3 text-base font-bold transition-colors",
                  taglia === t
                    ? "border-lamina bg-lamina text-inchiostro"
                    : "border-white/25 hover:border-oro",
                )}
              >
                {t}
              </button>
            ))}
          </div>
        </fieldset>
      ) : (
        taglie.length === 1 && (
          <p className="text-lg">
            Taglia <strong>{taglie[0]}</strong>
          </p>
        )
      )}

      <a {...linkChat} className={clsx(pulsante.pieno, "mt-6 w-full max-md:hidden")}>
        <InstagramLogo size={24} weight="bold" aria-hidden="true" />
        Tienilo da parte su Instagram
      </a>

      <div aria-live="polite">
        {copiato !== "no" && (
          <div className="mt-4 rounded-tag bg-banco p-4">
            <p className="flex items-center gap-2 font-bold">
              {copiato === "si" && (
                <Check size={20} weight="bold" className="text-oro" aria-hidden="true" />
              )}
              {copiato === "si"
                ? "Messaggio copiato: incollalo nella chat"
                : "Copia questo messaggio e incollalo nella chat"}
            </p>
            <p className="mt-1.5 select-all break-words text-[0.95rem] text-bianco/80">
              {messaggio}
            </p>
          </div>
        )}
      </div>

      <a
        href={vinted.href}
        target="_blank"
        rel="noopener noreferrer"
        className={clsx(pulsante.linea, "mt-4 w-full md:mt-3")}
      >
        {vinted.etichetta}
      </a>
      <p className="mt-3 text-bianco/80">
        {vinted.diretto
          ? "Su Vinted te lo spediscono a casa. "
          : "Se vuoi riceverlo a casa lo carichiamo noi su Vinted per te. "}
        Non trovi la tua taglia?{" "}
        <a href={INSTAGRAM_DM_URL} rel="noopener" className={linkTesto}>
          {CTA_INSTAGRAM}
        </a>
      </p>
      <button
        type="button"
        onClick={condividi}
        className="mt-2 flex min-h-11 items-center gap-2 font-semibold hover:text-oro"
      >
        <ShareNetwork size={20} weight="bold" aria-hidden="true" />
        <span aria-live="polite">{condiviso ? "Link copiato" : "Mandalo a un amico"}</span>
      </button>

      <div className="mt-5">
        <ProvaloAlFurgone />
      </div>

      <div className={barra}>
        <div className="leading-none">
          <p className="text-2xl font-extrabold leading-none tracking-tight text-oro">
            {product.price}€
          </p>
          {taglia ? (
            <p className="mt-1 text-[0.8rem] font-semibold text-bianco/80">Taglia {taglia}</p>
          ) : (
            taglie.length > 1 && (
              <button
                type="button"
                onClick={() => scelta.current?.scrollIntoView({ block: "center" })}
                className="-mb-2 pb-2 pt-1 text-[0.8rem] font-semibold underline underline-offset-2"
              >
                Scegli la taglia
              </button>
            )
          )}
        </div>
        <a {...linkChat} className={clsx(pulsante.pieno, "flex-1 px-3")}>
          <InstagramLogo size={22} weight="bold" aria-hidden="true" />
          {copiato === "si" ? "Copiato, incollalo in chat" : "Tienilo da parte"}
        </a>
      </div>
    </div>
  );
}
