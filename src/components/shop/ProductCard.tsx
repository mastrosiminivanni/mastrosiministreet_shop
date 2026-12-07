import Link from "next/link";
import clsx from "clsx";
import { etichettaTaglie, isLastPiece, isSoldOut, type Product } from "@/data/products";
import { ProductImage } from "./ProductImage";

const etichetta = "rounded-tag bg-nero/90 px-2 py-1 text-xs font-semibold";

/** Card del catalogo: la foto sta da sola, nome, taglia e prezzo stanno sotto, come su un cartellino. */
export function ProductCard({ product }: { product: Product }) {
  const sold = isSoldOut(product);
  const stato = product.tutteLeTaglie
    ? "Tutte le taglie"
    : isLastPiece(product)
      ? "Ultimo pezzo"
      : product.stock === 1
        ? "Pezzo unico"
        : "Pochi pezzi";

  return (
    <Link href={`/shop/${product.slug}`} className="group block">
      <div className="relative overflow-hidden rounded-tag bg-white/5">
        <ProductImage
          src={product.thumbs?.[0] ?? product.images[0]}
          alt={`${product.title}${sold ? " (venduto)" : ""}`}
          category={product.category}
          showTag={false}
          className={clsx(sold && "opacity-40 grayscale")}
        />
        <div className="absolute left-2 top-2 flex flex-col items-start gap-1">
          {sold ? (
            <span className="rounded-tag bg-bianco px-2 py-1 text-xs font-bold text-nero">
              Venduto
            </span>
          ) : (
            <span className={clsx(etichetta, "text-oro")}>{stato}</span>
          )}
          {product.images.length > 1 && (
            <span className={clsx(etichetta, "text-bianco/80")}>{product.images.length} foto</span>
          )}
          {product.isExample && <span className={clsx(etichetta, "text-bianco/70")}>Esempio</span>}
        </div>
      </div>
      <div className="flex items-start justify-between gap-3 pt-3">
        <div className="min-w-0">
          <h3 className="line-clamp-2 text-sm font-semibold leading-snug group-hover:text-oro">
            {product.title}
          </h3>
          <p className="mt-1 text-xs text-bianco/70">{product.tutteLeTaglie ? "Tutte le taglie" : `Taglia ${etichettaTaglie(product)}`}</p>
        </div>
        <p
          className={clsx(
            "shrink-0 text-xl font-extrabold leading-none tracking-tight",
            sold ? "text-bianco/50 line-through" : "text-oro",
          )}
        >
          <span className="sr-only">Prezzo </span>
          {product.price}€
        </p>
      </div>
    </Link>
  );
}
