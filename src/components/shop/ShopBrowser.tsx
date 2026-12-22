"use client";

import { useEffect, useMemo, useRef } from "react";
import clsx from "clsx";
import { SlidersHorizontal, X } from "@phosphor-icons/react";
import { haTaglia, isSoldOut, type Product } from "@/data/products";
import { conStatoLive, useCapiLive } from "@/lib/capiLive";
import { nomeReparto, ordinaTaglie, repartiPresenti, repartoDi } from "@/lib/reparti";
import { useFiltri, type Filtri, type Ordine } from "@/lib/useFiltri";
import { pulsante } from "@/components/ui/pulsanti";
import { ProductCard } from "./ProductCard";

const ORDINI: [Ordine, string][] = [
  ["novita", "Prima le novità"],
  ["prezzo-asc", "Prezzo più basso"],
  ["prezzo-desc", "Prezzo più alto"],
];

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
        "min-h-11 shrink-0 whitespace-nowrap rounded-full border px-4 text-[0.95rem] font-semibold transition-colors xl:px-3.5 xl:text-[0.9rem]",
        attivo
          ? "border-lamina bg-lamina text-inchiostro"
          : "border-white/25 text-bianco hover:border-oro",
      )}
    >
      {children}
    </button>
  );
}

function Gruppo({ titolo, children }: { titolo: string; children: React.ReactNode }) {
  return (
    <fieldset className="min-w-0">
      <legend className="font-bold">{titolo}</legend>
      <div className="mt-2.5 flex flex-wrap gap-2">{children}</div>
    </fieldset>
  );
}

/** Catalogo: reparti sempre in vista, taglia, prezzo e ordine nella finestra dei filtri. */
export function ShopBrowser({ products: dalSito }: { products: Product[] }) {
  const live = useCapiLive();
  const products = useMemo(() => conStatoLive(dalSito, live), [dalSito, live]);
  const [filtri, cambia] = useFiltri();
  const { reparto, taglia, prezzo, ordine, disponibili } = filtri;
  const finestra = useRef<HTMLDialogElement>(null);
  const cima = useRef<HTMLDivElement>(null);
  const riga = useRef<HTMLDivElement>(null);

  const reparti = useMemo(() => repartiPresenti(products.filter((p) => !isSoldOut(p))), [products]);
  const taglie = useMemo(() => ordinaTaglie(products.flatMap((p) => p.sizes)), [products]);
  // le soglie di prezzo sono quelle che servono davvero: i prezzi del catalogo, tranne il più alto
  const prezzi = useMemo(
    () => [...new Set(products.map((p) => p.price))].sort((a, b) => a - b).slice(0, -1),
    [products],
  );

  const list = useMemo(() => {
    const out = products.filter(
      (p) =>
        (!reparto || repartoDi(p) === reparto) &&
        (!taglia || haTaglia(p, taglia)) &&
        (!prezzo || p.price <= prezzo) &&
        (!disponibili || !isSoldOut(p)),
    );
    return out.sort((a, b) => {
      // I venduti restano visibili (social proof) ma in fondo.
      if (isSoldOut(a) !== isSoldOut(b)) return isSoldOut(a) ? 1 : -1;
      if (ordine === "prezzo-asc") return a.price - b.price;
      if (ordine === "prezzo-desc") return b.price - a.price;
      return b.createdAt.localeCompare(a.createdAt);
    });
  }, [products, reparto, taglia, prezzo, ordine, disponibili]);

  // il reparto scelto resta in vista nella riga che scorre, anche arrivando da un link o tornando indietro
  useEffect(() => {
    const el = riga.current;
    const scelto = el?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (el && scelto) el.scrollLeft = scelto.offsetLeft - (el.clientWidth - scelto.offsetWidth) / 2;
  }, [reparto]);

  /** Cambia un filtro e, se l'elenco è già scorso, torna al suo inizio: altrimenti si resta a metà di un elenco nuovo. */
  const applica = (cambi: Partial<Filtri>) => {
    cambia(cambi);
    const y = cima.current?.getBoundingClientRect().top ?? 0;
    if (y < 0) window.scrollTo({ top: window.scrollY + y - 56, behavior: "instant" });
  };
  const azzera = () =>
    applica({ reparto: "", taglia: "", prezzo: 0, disponibili: false, ordine: "novita" });

  // etichette dei filtri accesi nella finestra: si vedono e si tolgono senza riaprirla
  const accesi: [string, Partial<Filtri>][] = [
    ...(taglia ? [[`Taglia ${taglia}`, { taglia: "" }] as [string, Partial<Filtri>]] : []),
    ...(prezzo ? [[`Fino a ${prezzo}€`, { prezzo: 0 }] as [string, Partial<Filtri>]] : []),
    ...(disponibili
      ? [["Solo disponibili", { disponibili: false }] as [string, Partial<Filtri>]]
      : []),
  ];
  const venduti = list.filter(isSoldOut).length;
  const inVendita = list.length - venduti;
  const conto = `${inVendita} ${inVendita === 1 ? "capo" : "capi"}`;

  return (
    <div ref={cima}>
      <div className="sticky top-14 z-30 -mx-4 border-b border-white/15 bg-nero/95 backdrop-blur sm:-mx-6">
        <div
          ref={riga}
          role="group"
          aria-label="Reparti"
          className="senza-barra relative flex gap-2 overflow-x-auto px-4 py-2.5 sm:px-6 lg:flex-wrap"
        >
          <button
            type="button"
            onClick={() => finestra.current?.showModal()}
            aria-haspopup="dialog"
            className="flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-white/25 px-4 text-[0.95rem] font-semibold hover:border-oro xl:px-3.5 xl:text-[0.9rem]"
          >
            <SlidersHorizontal size={20} weight="bold" aria-hidden="true" />
            Filtri
            {accesi.length > 0 && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-lamina px-1 text-xs font-bold text-inchiostro">
                {accesi.length}
              </span>
            )}
          </button>
          <Chip attivo={!reparto} onClick={() => applica({ reparto: "" })}>
            Tutti
          </Chip>
          {reparti.map((r) => (
            <Chip
              key={r.id}
              attivo={reparto === r.id}
              onClick={() => applica({ reparto: reparto === r.id ? "" : r.id })}
            >
              {r.nome} <span className="font-normal opacity-80">{r.n}</span>
            </Chip>
          ))}
        </div>
      </div>

      <div className="flex min-h-14 flex-wrap items-center gap-x-4 gap-y-2 py-3">
        <p className="text-bianco/80" aria-live="polite">
          {list.length === 0
            ? "Nessun capo"
            : `${conto} ${inVendita === 1 ? "disponibile" : "disponibili"}`}
          {venduti > 0 && `, ${venduti} già ${venduti === 1 ? "venduto" : "venduti"}`}
          {ordine !== "novita" && `, ${ORDINI.find(([v]) => v === ordine)![1].toLowerCase()}`}
        </p>
        {accesi.map(([testo, togli]) => (
          <button
            key={testo}
            type="button"
            onClick={() => applica(togli)}
            aria-label={`Togli il filtro ${testo}`}
            className="flex min-h-9 items-center gap-1.5 rounded-full bg-banco pl-3.5 pr-2.5 text-sm font-semibold hover:text-oro"
          >
            {testo}
            <X size={14} weight="bold" aria-hidden="true" />
          </button>
        ))}
      </div>

      {list.length === 0 ? (
        <div className="py-10">
          <p className="text-2xl font-bold">Niente con questi filtri</p>
          <p className="mt-2 max-w-md text-bianco/80">
            {reparto
              ? `Tra ${nomeReparto(reparto).toLowerCase()} non c'è quello che cerchi`
              : "Quello che cerchi adesso non c'è"}
            , ma al furgone la roba cambia spesso. Togli un filtro o scrivici su Instagram.
          </p>
          <button type="button" onClick={azzera} className={clsx(pulsante.pieno, "mt-5")}>
            Azzera i filtri
          </button>
        </div>
      ) : (
        <ul className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 md:grid-cols-3 lg:grid-cols-4">
          {list.map((p) => (
            <li key={p.id} className="min-w-0">
              <ProductCard product={p} />
            </li>
          ))}
        </ul>
      )}

      <dialog
        ref={finestra}
        aria-labelledby="titolo-filtri"
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
        className="foglio rounded-t-2xl bg-nero text-bianco md:my-auto md:rounded-2xl"
      >
        <div className="flex items-center justify-between border-b border-white/15 py-2 pl-5 pr-2">
          <h2 id="titolo-filtri" className="text-xl font-bold">
            Filtri
          </h2>
          <button
            type="button"
            onClick={() => finestra.current?.close()}
            aria-label="Chiudi i filtri"
            className="flex h-12 w-12 items-center justify-center rounded-full hover:text-oro"
          >
            <X size={24} weight="bold" aria-hidden="true" />
          </button>
        </div>
        <div className="grid gap-6 px-5 py-5">
          {taglie.length > 0 && (
            <Gruppo titolo="Taglia">
              {taglie.map((t) => (
                <Chip
                  key={t}
                  attivo={taglia === t}
                  onClick={() => applica({ taglia: taglia === t ? "" : t })}
                >
                  {t}
                </Chip>
              ))}
            </Gruppo>
          )}
          {prezzi.length > 0 && (
            <Gruppo titolo="Prezzo">
              {prezzi.map((n) => (
                <Chip
                  key={n}
                  attivo={prezzo === n}
                  onClick={() => applica({ prezzo: prezzo === n ? 0 : n })}
                >
                  Fino a {n}€
                </Chip>
              ))}
            </Gruppo>
          )}
          <Gruppo titolo="Ordine">
            {ORDINI.map(([v, l]) => (
              <Chip key={v} attivo={ordine === v} onClick={() => applica({ ordine: v })}>
                {l}
              </Chip>
            ))}
          </Gruppo>
          <label className="flex min-h-11 items-center gap-3 font-semibold">
            <input
              type="checkbox"
              className="h-6 w-6 accent-lamina"
              checked={disponibili}
              onChange={(e) => applica({ disponibili: e.target.checked })}
            />
            Solo disponibili
          </label>
        </div>
        <div className="sticky bottom-0 flex gap-3 border-t border-white/15 bg-nero px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <button type="button" onClick={azzera} className={clsx(pulsante.linea, "px-4")}>
            Azzera
          </button>
          <button
            type="button"
            onClick={() => finestra.current?.close()}
            className={clsx(pulsante.pieno, "flex-1")}
          >
            Mostra {conto}
          </button>
        </div>
      </dialog>
    </div>
  );
}
