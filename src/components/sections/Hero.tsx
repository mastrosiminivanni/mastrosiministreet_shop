import Link from "next/link";
import clsx from "clsx";
import { Hero3D } from "@/components/3d/Hero3D";
import { pagina, pulsante } from "@/components/ui/pulsanti";
import { CartelloOggi } from "./CartelloOggi";

/**
 * Il furgone parcheggiato sotto il cartello del paese di oggi: la prima cosa che si capisce è chi siamo e dove siamo.
 * Su telefono i blocchi stanno in colonna (nome, testo, furgone, pulsante) e sotto spuntano già i capi.
 * Da computer il testo sta in alto a sinistra, sopra la strada, e il furgone riempie lo sfondo.
 */
export function Hero() {
  return (
    <section className="relative isolate overflow-hidden bg-nero">
      <div className={clsx(pagina, "flex flex-col pb-4 pt-5 lg:min-h-[min(84svh,48rem)] lg:pb-12 lg:pt-12")}>
        <h1 className="titolo relative z-10 text-[clamp(2.3rem,12.1vw,5rem)] lg:text-[clamp(3rem,6.6vw,5.1rem)]">
          Mastrosimini <span className="block text-oro">Street Shop</span>
        </h1>

        <div className="contents lg:mt-5 lg:block lg:max-w-[22rem]">
          <p className="relative z-10 mt-3 text-[1.05rem] font-medium leading-snug text-bianco/90 text-pretty sm:max-w-[32rem] lg:mt-0 lg:text-xl lg:leading-snug">
            Abbigliamento uomo nuovo, street e oversize, dai 25€. Quando lo trovi, è tuo. Domani chissà.
          </p>

          {/* la scena: cartello dietro, furgone davanti. Su telefono si tagliano i margini vuoti dell'immagine */}
          <div className="relative -mx-4 mt-3 h-[13.5rem] overflow-hidden sm:-mx-6 sm:h-[23rem] lg:absolute lg:inset-0 lg:m-0 lg:h-auto">
            <CartelloOggi parte="figura" />
            <div className="pointer-events-none absolute -inset-x-1 -bottom-[3.6rem] h-[18.5rem] sm:h-[29rem] lg:inset-0 lg:-bottom-[14%] lg:h-auto">
              <Hero3D />
            </div>
            {/* il link sta sopra la scena, nello stesso punto del cartello disegnato */}
            <CartelloOggi parte="link" />
          </div>
          <div className="relative z-10 mt-3 lg:mt-7">
            <Link href="/shop" className={clsx(pulsante.pieno, "w-full")}>
              Guarda cosa c&apos;è nel furgone
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
