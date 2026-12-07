"use client";

import { useMemo, useState } from "react";
import clsx from "clsx";
import { CATEGORY_LABEL, haTaglia, isSoldOut, type Category, type Product } from "@/data/products";
import { conStatoLive, useCapiLive } from "@/lib/capiLive";
import { ProductCard } from "./ProductCard";

type Sort = "novita" | "prezzo-asc" | "prezzo-desc";

const selectCls =
  "mt-1 min-h-11 w-full rounded-tag border border-white/20 bg-nero px-3 text-sm font-semibold text-bianco";
const labelCls = "text-xs font-medium text-bianco/70";

function Chip({
  attivo,
  onClick,
  children,
}: {
  attivo: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={attivo}
      onClick={onClick}
      className={clsx(
        "min-h-11 shrink-0 rounded-full border px-4 text-sm font-semibold transition-colors",
        attivo ? "border-oro bg-oro text-tinta" : "border-white/20 text-bianco hover:border-oro",
      )}
    >
      {children}
    </button>
  );
}

/** Catalogo con filtri (categoria, taglia, prezzo) e ordinamento. */
export function ShopBrowser({ products: staticiProdotti }: { products: Product[] }) {
  const live = useCapiLive();
  const products = useMemo(() => conStatoLive(staticiProdotti, live), [staticiProdotti, live]);
  const [category, setCategory] = useState<Category | "">("");
  const [size, setSize] = useState("");
  const [maxPrice, setMaxPrice] = useState(0);
  const [sort, setSort] = useState<Sort>("novita");
  const [onlyAvailable, setOnlyAvailable] = useState(false);

  const sizes = useMemo(() => [...new Set(products.flatMap((p) => p.sizes))].sort(), [products]);
  const categorie = useMemo(
    () =>
      (Object.keys(CATEGORY_LABEL) as Category[])
        .map((k) => ({ k, n: products.filter((x) => x.category === k).length }))
        .filter((c) => c.n > 0),
    [products],
  );

  const list = useMemo(() => {
    const out = products.filter(
      (p) =>
        (!category || p.category === category) &&
        (!size || haTaglia(p, size)) &&
        (!maxPrice || p.price <= maxPrice) &&
        (!onlyAvailable || !isSoldOut(p)),
    );
    out.sort((a, b) => {
      // I venduti restano visibili (social proof) ma in fondo.
      if (isSoldOut(a) !== isSoldOut(b)) return isSoldOut(a) ? 1 : -1;
      if (sort === "prezzo-asc") return a.price - b.price;
      if (sort === "prezzo-desc") return b.price - a.price;
      return b.createdAt.localeCompare(a.createdAt);
    });
    return out;
  }, [products, category, size, maxPrice, sort, onlyAvailable]);

  const filtriAttivi = Boolean(category || size || maxPrice || onlyAvailable);
  function azzera() {
    setCategory("");
    setSize("");
    setMaxPrice(0);
    setOnlyAvailable(false);
    setSort("novita");
  }

  return (
    <div>
      <form onSubmit={(e) => e.preventDefault()} aria-label="Filtri">
        <fieldset>
          <legend className="sr-only">Categoria</legend>
          {/* su telefono le categorie scorrono di lato, da tablet vanno a capo */}
          <div className="senza-barra -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
            <Chip attivo={category === ""} onClick={() => setCategory("")}>
              Tutti ({products.length})
            </Chip>
            {categorie.map(({ k, n }) => (
              <Chip
                key={k}
                attivo={category === k}
                onClick={() => setCategory(category === k ? "" : k)}
              >
                {CATEGORY_LABEL[k]} ({n})
              </Chip>
            ))}
          </div>
        </fieldset>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <label className={labelCls}>
            Taglia
            <select className={selectCls} value={size} onChange={(e) => setSize(e.target.value)}>
              <option value="">Tutte</option>
              {sizes.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label className={labelCls}>
            Prezzo
            <select
              className={selectCls}
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
            >
              <option value={0}>Tutti</option>
              <option value={20}>Fino a 20€</option>
              <option value={25}>Fino a 25€</option>
              <option value={30}>Fino a 30€</option>
              <option value={40}>Fino a 40€</option>
            </select>
          </label>
          <label className={labelCls}>
            Ordina
            <select
              className={selectCls}
              value={sort}
              onChange={(e) => setSort(e.target.value as Sort)}
            >
              <option value="novita">Novità</option>
              <option value="prezzo-asc">Prezzo ↑</option>
              <option value="prezzo-desc">Prezzo ↓</option>
            </select>
          </label>
          <label className="flex min-h-11 items-center gap-2 self-end text-sm font-semibold">
            <input
              type="checkbox"
              className="h-5 w-5 accent-oro"
              checked={onlyAvailable}
              onChange={(e) => setOnlyAvailable(e.target.checked)}
            />
            Solo disponibili
          </label>
        </div>
      </form>

      <div className="mt-4 flex min-h-11 items-center justify-between gap-3">
        <p className="text-sm text-bianco/70" aria-live="polite">
          {list.length} capi
        </p>
        {filtriAttivi && (
          <button
            type="button"
            onClick={azzera}
            className="min-h-11 text-sm font-semibold text-oro underline underline-offset-4"
          >
            Azzera i filtri
          </button>
        )}
      </div>
      {list.length === 0 ? (
        <p className="mt-6 max-w-md text-lg font-semibold">
          Niente con questi filtri. Il furgone cambia ogni giorno: togli un filtro o riprova domani.
        </p>
      ) : (
        <ul className="mt-2 grid grid-cols-2 gap-x-3 gap-y-7 md:grid-cols-3 lg:grid-cols-4">
          {list.map((p) => (
            <li key={p.id}>
              <ProductCard product={p} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
