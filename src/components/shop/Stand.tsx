"use client";

import { useEffect, useRef, useState } from "react";
import { CaretLeft, CaretRight } from "@phosphor-icons/react";
import type { Product } from "@/data/products";
import { ProductCard } from "./ProductCard";

const freccia =
  "flex h-12 w-12 items-center justify-center rounded-full border-2 border-white/25 hover:border-oro hover:text-oro disabled:opacity-30 disabled:hover:border-white/25 disabled:hover:text-inherit";

/**
 * I capi in fila, da scorrere di lato con il dito. Con il mouse si usano le frecce.
 */
export function Stand({ products, titolo }: { products: Product[]; titolo: React.ReactNode }) {
  const pista = useRef<HTMLUListElement>(null);
  const [fine, setFine] = useState({ inizio: true, fondo: false });

  useEffect(() => {
    const el = pista.current;
    if (!el) return;
    const aggiorna = () => {
      setFine({
        inizio: el.scrollLeft < 8,
        fondo: el.scrollLeft + el.clientWidth > el.scrollWidth - 8,
      });
    };
    aggiorna();
    el.addEventListener("scroll", aggiorna, { passive: true });
    window.addEventListener("resize", aggiorna);
    return () => {
      el.removeEventListener("scroll", aggiorna);
      window.removeEventListener("resize", aggiorna);
    };
  }, [products.length]);

  const spingi = (verso: 1 | -1) => {
    const el = pista.current;
    el?.scrollBy({
      left: verso * el.clientWidth * 0.8,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
  };

  return (
    <div>
      <div className="mx-auto flex max-w-6xl items-end justify-between gap-4 px-4 sm:px-6">
        {titolo}
        <div className="hidden shrink-0 gap-2 md:flex">
          <button
            type="button"
            className={freccia}
            onClick={() => spingi(-1)}
            disabled={fine.inizio}
            aria-label="Capi precedenti"
          >
            <CaretLeft size={22} weight="bold" aria-hidden="true" />
          </button>
          <button
            type="button"
            className={freccia}
            onClick={() => spingi(1)}
            disabled={fine.fondo}
            aria-label="Altri capi"
          >
            <CaretRight size={22} weight="bold" aria-hidden="true" />
          </button>
        </div>
      </div>
      <ul
        ref={pista}
        className="senza-barra relative mt-5 flex snap-x scroll-px-4 gap-4 overflow-x-auto px-4 pb-2 sm:scroll-px-6 sm:gap-6 sm:px-6 xl:scroll-px-[calc((100vw-72rem)/2+1.5rem)] xl:px-[calc((100vw-72rem)/2+1.5rem)]"
      >
        {products.map((p) => (
          <li key={p.id} className="w-[42vw] max-w-[15rem] shrink-0 snap-start sm:w-[15rem]">
            <ProductCard product={p} sizes="(max-width: 640px) 42vw, 240px" />
          </li>
        ))}
      </ul>
    </div>
  );
}
