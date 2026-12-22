"use client";

import { useMemo } from "react";
import Link from "next/link";
import clsx from "clsx";
import { isSoldOut, type Product } from "@/data/products";
import { conStatoLive, useCapiLive } from "@/lib/capiLive";
import { linkTesto } from "@/components/ui/pulsanti";
import { Stand } from "@/components/shop/Stand";

/** Gli ultimi capi saliti sul furgone, in home. Lo stato "venduto" arriva dal vivo, come nel catalogo. */
export function NuoviArrivi({ products }: { products: Product[] }) {
  const live = useCapiLive();
  const capi = useMemo(
    () =>
      conStatoLive(products, live)
        .filter((p) => !isSoldOut(p))
        .slice(0, 8),
    [products, live],
  );
  if (capi.length === 0) return null;
  return (
    <section aria-labelledby="nuovi-arrivi" className="pt-6 md:pt-14">
      <Stand
        products={capi}
        titolo={
          <div className="flex w-full items-baseline justify-between gap-4 md:justify-start md:gap-8">
            <h2 id="nuovi-arrivi" className="titolo text-[1.7rem] sm:text-5xl">
              Appena arrivati
            </h2>
            <Link href="/shop/" className={clsx(linkTesto, "shrink-0 py-2")}>
              Vedi tutti
            </Link>
          </div>
        }
      />
    </section>
  );
}
