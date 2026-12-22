"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, ViewTransition } from "react";
import { asset } from "@/lib/asset";
import { nonDisponibile, useCapiLive } from "@/lib/capiLive";
import { titoloCorto } from "@/lib/reparti";
import { useCan3D } from "@/lib/webgl";
import type { Product } from "@/data/products";
import { SceneBoundary } from "@/components/3d/SceneBoundary";

// La scena 3D si scarica a parte, dopo che la pagina è già utilizzabile.
const HeroScene = dynamic(() => import("@/components/3d/HeroScene"), { ssr: false });

/** Quanto aspettare dopo il caricamento della pagina prima di far partire il 3D (il testo e i pulsanti sono già usabili). */
const ATTESA_3D_MS = Number(process.env.NEXT_PUBLIC_ATTESA_3D_MS ?? 3000); // modificabile solo per le prove di velocità

/**
 * Il palco della prima schermata. Subito c'è l'immagine del furgone; dopo ~3 secondi (o al primo tocco/scorrimento) arriva la
 * scena 3D. Da lì lo scorrimento della pagina è la regia: il furgone si gira, la portiera scorre, i capi escono.
 * Senza 3D (browser vecchio, "riduci movimento", telefono lento) resta l'immagine e la sezione è alta il normale.
 *
 * `capi`: quelli che escono dal furgone. I loro link qui sono solo per chi guarda: gli stessi capi, con link veri per tastiera
 * e lettori di schermo, stanno subito sotto in "Appena arrivati" e nello shop.
 */
export function Palco({ capi, children }: { capi: Product[]; children: React.ReactNode }) {
  const can3D = useCan3D();
  const live = useCapiLive();
  const [avvia, setAvvia] = useState(false);
  const [pronto, setPronto] = useState(false);
  const [scelto, setScelto] = useState<string | null>(null);
  const sezione = useRef<HTMLElement>(null);
  const fermo = useRef<HTMLDivElement>(null);
  const scorso = useRef(0);
  const posto3D = useRef({ sposta: 0, alto: 300 });
  const sopra = useRef(-1);
  const cartellini = useRef<(HTMLElement | null)[]>([]);

  const inScena = useMemo(
    () => capi.filter((p) => p.ritaglio && !nonDisponibile(live, p.id, p.daFile)),
    [capi, live],
  );
  const ritagli = useMemo(
    () =>
      inScena.map(({ ritaglio: r }) => ({
        ...r!,
        src: asset(r!.src),
        retro: r!.retro && { ...r!.retro, src: asset(r!.retro.src) },
      })),
    [inScena],
  );

  useEffect(() => {
    if (!can3D) return;
    let timer: number | undefined;
    const parti = () => setAvvia(true);
    const dopoCaricamento = () => {
      timer = window.setTimeout(parti, ATTESA_3D_MS);
    };
    if (document.readyState === "complete") dopoCaricamento();
    else window.addEventListener("load", dopoCaricamento, { once: true });
    const gesti = ["pointerdown", "touchstart", "keydown", "wheel", "scroll"] as const;
    for (const g of gesti) window.addEventListener(g, parti, { once: true, passive: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("load", dopoCaricamento);
      for (const g of gesti) window.removeEventListener(g, parti);
    };
  }, [can3D]);

  useEffect(() => {
    const ok = () => setPronto(true);
    window.addEventListener("ms-van-ready", ok);
    return () => window.removeEventListener("ms-van-ready", ok);
  }, []);

  // lo scorrimento diventa un numero da 0 a 1: lo leggono la scena (scorso) e il CSS (--p)
  useEffect(() => {
    const s = sezione.current;
    const f = fermo.current;
    if (!s || !f) return;
    const leggi = () => {
      const corsa = s.offsetHeight - f.offsetHeight;
      const p = corsa > 1 ? Math.min(1, Math.max(0, (f.offsetTop || 0) / corsa)) : 0;
      scorso.current = p;
      s.style.setProperty("--p", p.toFixed(4));
      s.dataset.fase = p < 0.1 ? "inizio" : "aperto";
    };
    const misura = () => {
      const spazio = f.querySelector<HTMLElement>(".palco-posto");
      const a = f.getBoundingClientRect();
      const b = spazio?.getBoundingClientRect();
      if (b)
        posto3D.current = { sposta: b.top + b.height / 2 - (a.top + a.height / 2), alto: b.height };
      leggi();
    };
    misura();
    const ro = new ResizeObserver(misura);
    ro.observe(f);
    window.addEventListener("scroll", leggi, { passive: true });
    void document.fonts?.ready.then(misura);
    return () => {
      ro.disconnect();
      window.removeEventListener("scroll", leggi);
    };
  }, []);

  const conScena = capi.length > 0;
  return (
    <section
      ref={sezione}
      className="palco"
      data-capi={conScena || undefined}
      data-pronto={pronto || undefined}
    >
      <div ref={fermo} className="palco-fermo">
        {children}
        {can3D && avvia && (
          <div
            className={`pointer-events-none absolute inset-0 transition-opacity duration-500 ${pronto ? "opacity-100" : "opacity-0"}`}
          >
            <SceneBoundary fallback={<SenzaScena torna={() => setPronto(false)} />}>
              <HeroScene
                capi={ritagli}
                scorso={scorso}
                posto={posto3D}
                sopra={sopra}
                cartellini={cartellini}
                congela={scelto !== null}
              />
            </SceneBoundary>
          </div>
        )}
        {conScena && (
          <>
            <p className="palco-frase titolo">Quando lo trovi, è tuo.</p>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
            >
              {inScena.map((p, i) => (
                <Link
                  key={p.id}
                  ref={(el) => {
                    cartellini.current[i] = el;
                  }}
                  href={`/shop/${p.slug}`}
                  tabIndex={-1}
                  onClick={() => setScelto(p.id)}
                  onPointerEnter={(e) => {
                    if (e.pointerType === "mouse") sopra.current = i;
                  }}
                  onPointerLeave={() => {
                    sopra.current = -1;
                  }}
                  className="cartellino"
                >
                  <span className="block h-[var(--alto)]">
                    {/* al tocco il capo 3D diventa un'immagine vera, che vola fino alla foto della scheda */}
                    {scelto === p.id && (
                      <ViewTransition name={`capo-${p.slug}`} share="capo" default="none">
                        {/* eslint-disable-next-line @next/next/no-img-element -- già scaricata dalla scena */}
                        <img
                          src={asset(p.ritaglio!.src)}
                          alt=""
                          decoding="sync"
                          className="h-full w-full object-contain"
                        />
                      </ViewTransition>
                    )}
                  </span>
                  <span className="cartellino-testo">
                    <span className="rounded-full bg-lamina px-3.5 py-1 text-xl font-extrabold leading-tight text-inchiostro">
                      {p.price}€
                    </span>
                    <span className="mt-1.5 whitespace-nowrap rounded-full bg-nero px-3 py-1 text-sm font-semibold leading-tight">
                      {titoloCorto(p.title)}
                    </span>
                  </span>
                </Link>
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}

/** Il 3D si è rotto a metà: torna l'immagine e si toglie lo scorrimento in più, che senza scena sarebbe una pagina ferma. */
function SenzaScena({ torna }: { torna: () => void }) {
  useEffect(() => {
    delete document.documentElement.dataset.scena;
    torna();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- una volta sola, quando compare
  }, []);
  return null;
}
