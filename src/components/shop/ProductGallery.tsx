"use client";

import { useRef, useState, ViewTransition } from "react";
import clsx from "clsx";
import { CaretLeft, CaretRight } from "@phosphor-icons/react";
import type { Product } from "@/data/products";
import { FotoCapo } from "./FotoCapo";

const freccia =
  "absolute top-1/2 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-black/70 text-crema hover:bg-black md:flex";

/** Galleria 3:4: su telefono si scorre con il dito e la foto prende tutta la larghezza, su computer miniature e frecce. */
export function ProductGallery({ product }: { product: Product }) {
  const [i, setI] = useState(0);
  const pista = useRef<HTMLUListElement>(null);
  const n = product.images.length;

  function vaiA(idx: number) {
    const el = pista.current;
    if (!el) return;
    el.scrollTo({
      left: idx * el.clientWidth,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
  }

  return (
    <div className="min-w-0 md:flex md:flex-row-reverse md:gap-3">
      <div className="relative min-w-0 md:flex-1">
        <ul
          ref={pista}
          onScroll={(e) => {
            const el = e.currentTarget;
            setI(Math.round(el.scrollLeft / el.clientWidth));
          }}
          tabIndex={0}
          aria-label={`Foto di ${product.title}`}
          onKeyDown={(e) => {
            if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
            e.preventDefault();
            vaiA(e.key === "ArrowRight" ? Math.min(n - 1, i + 1) : Math.max(0, i - 1));
          }}
          className="senza-barra flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain md:rounded-tag"
        >
          {product.images.map((src, idx) => (
            <li key={src} className="w-full shrink-0 snap-center">
              {/* la prima foto arriva in volo dalla card toccata (vedi ProductCard e Palco) */}
              <ViewTransition
                name={idx === 0 ? `capo-${product.slug}` : undefined}
                share="capo"
                default="none"
              >
                <FotoCapo
                  src={src}
                  alt={`${product.title}, foto ${idx + 1} di ${n}`}
                  category={product.category}
                  priority={idx === 0}
                  sizes="(max-width: 768px) 100vw, 50vw"
                />
              </ViewTransition>
            </li>
          ))}
        </ul>
        {n > 1 && (
          <>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute right-3 top-3 rounded-full bg-black/70 px-3 py-1 text-sm font-semibold text-crema"
            >
              {i + 1} / {n}
            </span>
            {i > 0 && (
              <button
                type="button"
                onClick={() => vaiA(i - 1)}
                aria-label="Foto precedente"
                className={clsx(freccia, "left-3")}
              >
                <CaretLeft size={24} weight="bold" aria-hidden="true" />
              </button>
            )}
            {i < n - 1 && (
              <button
                type="button"
                onClick={() => vaiA(i + 1)}
                aria-label="Foto successiva"
                className={clsx(freccia, "right-3")}
              >
                <CaretRight size={24} weight="bold" aria-hidden="true" />
              </button>
            )}
            {/* telefono: una tacca per foto, si può anche toccare */}
            <div className="flex px-3 md:hidden">
              {product.images.map((src, idx) => (
                <button
                  key={src}
                  type="button"
                  onClick={() => vaiA(idx)}
                  aria-label={`Foto ${idx + 1}`}
                  aria-current={idx === i}
                  className="flex h-7 flex-1 items-center px-1"
                >
                  <span
                    className={clsx(
                      "h-1 w-full rounded-full transition-colors",
                      idx === i ? "bg-lamina" : "bg-white/25",
                    )}
                  />
                </button>
              ))}
            </div>
          </>
        )}
      </div>
      {n > 1 && (
        <ul className="hidden w-16 shrink-0 flex-col gap-2 md:flex lg:w-20">
          {product.images.map((src, idx) => (
            <li key={src}>
              <button
                type="button"
                onClick={() => vaiA(idx)}
                aria-label={`Foto ${idx + 1}`}
                aria-current={idx === i}
                className={clsx(
                  "block w-full overflow-hidden rounded-tag border-2",
                  idx === i ? "border-lamina" : "border-transparent opacity-70 hover:opacity-100",
                )}
              >
                <FotoCapo
                  src={product.thumbs?.[idx] ?? src}
                  alt=""
                  category={product.category}
                  sizes="80px"
                />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
