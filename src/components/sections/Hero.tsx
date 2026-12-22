import Link from "next/link";
import clsx from "clsx";
import { CaretDown } from "@phosphor-icons/react/dist/ssr";
import type { Product } from "@/data/products";
import { pagina, pulsante } from "@/components/ui/pulsanti";
import { CartelloOggi } from "./CartelloOggi";
import { Palco } from "./Palco";
import { PosterFurgone } from "./PosterFurgone";

/**
 * La prima schermata: chi siamo, dove siamo oggi (il cartello dietro il furgone) e un solo pulsante.
 * Scorrendo si apre la portiera e i capi escono: la scena sta in Palco, qui ci sono i testi, che si leggono anche senza 3D.
 */
export function Hero({ capi }: { capi: Product[] }) {
  return (
    <Palco capi={capi}>
      <div className={clsx(pagina, "palco-inizio")}>
        <div className="relative z-10">
          <h1 className="titolo text-[clamp(2.3rem,12.1vw,5rem)] largo:text-[clamp(3rem,6.6vw,5.6rem)]">
            Mastrosimini <span className="block text-oro">Street Shop</span>
          </h1>
          <p className="mt-3 text-[1.05rem] font-medium leading-snug text-bianco/90 text-pretty sm:max-w-[32rem] largo:mt-5 largo:max-w-[24rem] largo:text-xl largo:leading-snug">
            Abbigliamento uomo nuovo, street e oversize, dai 25€, nei mercati della provincia di
            Bari. <span className="senza-scena">Quando lo trovi, è tuo. Domani chissà.</span>
          </p>
        </div>

        {/* lo spazio del furgone: la scena si centra qui, il cartello del paese gli sta dietro */}
        <div className="palco-posto">
          <CartelloOggi parte="figura" />
          <PosterFurgone />
          <PosterFurgone chiaro />
          <CartelloOggi parte="link" />
        </div>

        <div className="relative z-10 largo:mt-7 largo:w-[24rem]">
          <Link href="/shop" className={clsx(pulsante.pieno, "w-full")}>
            Guarda cosa c&apos;è nel furgone
          </Link>
          <p className="solo-scena mt-2 flex items-center justify-center gap-1.5 text-sm font-semibold text-bianco/80 largo:mt-4">
            <CaretDown size={16} weight="bold" aria-hidden="true" className="invito" />
            Scorri e apriamo la portiera
          </p>
        </div>
      </div>
    </Palco>
  );
}
