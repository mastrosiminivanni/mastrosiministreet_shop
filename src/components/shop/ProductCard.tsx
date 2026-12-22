"use client";

import Link from "next/link";
import { useState, ViewTransition } from "react";
import clsx from "clsx";
import { etichettaTaglie, isLastPiece, isSoldOut, isUnique, type Product } from "@/data/products";
import { titoloBreve } from "@/lib/reparti";
import { FotoCapo } from "./FotoCapo";

/**
 * Card del catalogo: la foto sta da sola, prezzo, nome e taglia stanno sotto, come su un cartellino.
 * Quando la si tocca, la foto vola e diventa quella grande della scheda (stesso nome di transizione in ProductGallery).
 * Il nome si dà solo al tocco: lo stesso capo può comparire in più punti della pagina e i nomi devono essere unici.
 */
export function ProductCard({ product, sizes }: { product: Product; sizes?: string }) {
  const [scelto, setScelto] = useState(false);
  const sold = isSoldOut(product);
  // si segnala solo quello che cambia la decisione: il numero di foto o "tutte le taglie" (scritto sotto) no
  const avviso = sold
    ? "Venduto"
    : isLastPiece(product)
      ? "Ultimo pezzo"
      : isUnique(product)
        ? "Pezzo unico"
        : null;

  return (
    <Link href={`/shop/${product.slug}`} onClick={() => setScelto(true)} className="group block">
      <div className="relative overflow-hidden rounded-tag">
        <ViewTransition
          name={scelto ? `capo-${product.slug}` : undefined}
          share="capo"
          default="none"
        >
          <FotoCapo
            src={product.thumbs?.[0] ?? product.images[0]}
            alt={`${product.title}${sold ? " (venduto)" : ""}`}
            category={product.category}
            sizes={sizes}
            className={clsx(sold && "opacity-45 grayscale")}
          />
        </ViewTransition>
        {product.isExample && (
          <span className="absolute left-2 top-2 rounded-tag bg-nero/90 px-2 py-1 text-xs font-semibold">
            Esempio
          </span>
        )}
      </div>
      <div className="mt-3 flex items-baseline justify-between gap-2">
        <p
          className={clsx(
            "text-2xl font-extrabold leading-none tracking-tight",
            sold ? "text-bianco/60 line-through decoration-2" : "text-oro",
          )}
        >
          <span className="sr-only">Prezzo </span>
          {product.price}€
        </p>
        {avviso && (
          <span
            className={clsx("text-xs font-semibold", sold ? "text-bianco/80" : "text-bianco/75")}
          >
            {avviso}
          </span>
        )}
      </div>
      <h3 className="mt-2 line-clamp-2 text-[0.95rem] font-medium leading-snug decoration-1 underline-offset-4 group-hover:underline">
        {titoloBreve(product.title)}
      </h3>
      <p className="mt-1 text-sm text-bianco/70">
        {product.tutteLeTaglie ? "Tutte le taglie" : `Taglia ${etichettaTaglie(product)}`}
      </p>
    </Link>
  );
}
