"use client";

import { useMemo } from "react";
import Link from "next/link";
import { isSoldOut, type Product } from "@/data/products";
import { conStatoLive, useCapiLive } from "@/lib/capiLive";
import { ProductCard } from "@/components/shop/ProductCard";

/** Gli ultimi capi saliti sul furgone, in home. Lo stato "venduto" arriva dal vivo, come nel catalogo. */
export function NuoviArrivi({ products }: { products: Product[] }) {
  const live = useCapiLive();
  const capi = useMemo(
    () =>
      conStatoLive(products, live)
        .filter((p) => !isSoldOut(p))
        .slice(0, 4),
    [products, live],
  );
  if (capi.length === 0) return null;
  return (
    <section aria-labelledby="nuovi-arrivi" className="mx-auto max-w-5xl px-4 py-12">
      <div className="flex items-end justify-between gap-4">
        <h2 id="nuovi-arrivi" className="titolo text-3xl sm:text-5xl">
          Appena arrivati
        </h2>
        <Link
          href="/shop/"
          className="flex min-h-11 shrink-0 items-center text-sm font-semibold text-oro underline underline-offset-4"
        >
          Tutto il furgone
        </Link>
      </div>
      <p className="mt-2 max-w-md text-sm text-bianco/70">
        Gli ultimi capi saliti sul furgone. Passa al mercato oppure prenotali su Instagram.
      </p>
      <ul className="mt-6 grid grid-cols-2 gap-x-3 gap-y-7 md:grid-cols-4">
        {capi.map((p) => (
          <li key={p.id}>
            <ProductCard product={p} />
          </li>
        ))}
      </ul>
    </section>
  );
}
