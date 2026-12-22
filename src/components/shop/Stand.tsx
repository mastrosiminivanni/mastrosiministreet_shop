"use client";

import { useEffect, useRef, useState } from "react";
import { CaretLeft, CaretRight } from "@phosphor-icons/react";
import type { Product } from "@/data/products";
import { ProductCard } from "./ProductCard";

const freccia =
  "flex h-12 w-12 items-center justify-center rounded-full border-2 border-white/25 hover:border-oro hover:text-oro disabled:opacity-30 disabled:hover:border-white/25 disabled:hover:text-inherit";

/** Gruccia che aggancia la foto alla sbarra: il gancio sta sulla sbarra, le spalle arrivano ai bordi della foto. */
function Gruccia() {
  return (
    <svg
      viewBox="0 0 200 46"
      preserveAspectRatio="none"
      className="block h-10 w-full text-[#8b857a]"
      aria-hidden="true"
    >
      <path
        d="M100 20c0-5 7-6 7-12a7 7 0 0 0-14-1M100 20 6 46M100 20l94 26"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

/**
 * Lo stand del banco: i capi sono appesi a una sbarra che si scorre di lato, e dondolano seguendo la spinta.
 * Con "riduci movimento" restano fermi. Con il mouse si usano le frecce.
 */
export function Stand({ products, titolo }: { products: Product[]; titolo: React.ReactNode }) {
  const pista = useRef<HTMLUListElement>(null);
  const [fine, setFine] = useState({ inizio: true, fondo: false });

  useEffect(() => {
    const el = pista.current;
    if (!el) return;
    const fermo = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let prima = el.scrollLeft;
    let timer: number | undefined;
    const aggiorna = () => {
      setFine({
        inizio: el.scrollLeft < 8,
        fondo: el.scrollLeft + el.clientWidth > el.scrollWidth - 8,
      });
    };
    const alloScorrere = () => {
      aggiorna();
      if (fermo) return;
      const spinta = el.scrollLeft - prima;
      prima = el.scrollLeft;
      el.style.setProperty("--dondolo", String(Math.max(-4, Math.min(4, spinta * 0.16))));
      window.clearTimeout(timer);
      timer = window.setTimeout(() => el.style.setProperty("--dondolo", "0"), 70);
    };
    aggiorna();
    el.addEventListener("scroll", alloScorrere, { passive: true });
    window.addEventListener("resize", aggiorna);
    return () => {
      window.clearTimeout(timer);
      el.removeEventListener("scroll", alloScorrere);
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
      <div className="relative mt-6">
        <div className="absolute inset-x-0 top-[5px] h-[5px] bg-lamina" aria-hidden="true" />
        <ul
          ref={pista}
          className="senza-barra relative flex snap-x scroll-px-4 gap-4 overflow-x-auto px-4 pb-2 sm:scroll-px-6 sm:gap-6 sm:px-6 xl:scroll-px-[calc((100vw-72rem)/2+1.5rem)] xl:px-[calc((100vw-72rem)/2+1.5rem)]"
        >
          {products.map((p) => (
            <li
              key={p.id}
              className="appeso w-[42vw] max-w-[15rem] shrink-0 snap-start sm:w-[15rem]"
            >
              <Gruccia />
              <ProductCard product={p} sizes="(max-width: 640px) 42vw, 240px" />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
