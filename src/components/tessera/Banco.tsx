"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { encode } from "uqr";
import { MARKETS } from "@/data/markets";
import { piena, type Esito, type StoreBanco, type Tessera } from "@/lib/tessera/regole";
import { Cartello } from "@/components/ui/Cartello";
import { pulsante } from "@/components/ui/pulsanti";
import { Impuntura, Telo } from "./Stoffa";
import { Toppa } from "./Toppa";

type Schermata =
  | { tipo: "pronto" }
  | { tipo: "qr"; qr: string; secondi: number }
  | { tipo: "esito"; esito: Esito; tessera: Tessera }
  | { tipo: "consegnato"; comprato: boolean };

const messaggio = (e: unknown) =>
  e instanceof Error && e.message ? e.message : "Non c'è rete. Riprova tra un attimo.";

/**
 * Il telefono del banco. C'è un pulsante solo: si preme dopo un acquisto, il cliente inquadra il QR,
 * e lo schermo dice da solo cosa è successo e se c'è un omaggio da consegnare.
 */
export function Banco({
  store,
  paeseOggi,
  indirizzo,
  onQr,
}: {
  store: StoreBanco;
  /** il mercato di oggi; null nei giorni senza mercato, e allora si sceglie a mano */
  paeseOggi: string | null;
  /** indirizzo della tessera a cui porta il QR */
  indirizzo: (qr: string) => string;
  /** nella dimostrazione il QR si tocca invece di inquadrarlo */
  onQr?: (qr: string) => void;
}) {
  const [scelto, setScelto] = useState<string | null>(null);
  const paese = paeseOggi ?? scelto;
  const [s, setS] = useState<Schermata>({ tipo: "pronto" });
  const [occupato, setOccupato] = useState(false);
  const [errore, setErrore] = useState("");

  async function nuovaToppa() {
    if (!paese || occupato) return;
    setOccupato(true);
    setErrore("");
    try {
      setS({ tipo: "qr", ...(await store.nuovoQr(paese)) });
    } catch (e) {
      setErrore(messaggio(e));
      setS({ tipo: "pronto" });
    }
    setOccupato(false);
  }

  async function consegna(t: Tessera, comprato: boolean) {
    setOccupato(true);
    setErrore("");
    try {
      await store.consegna(t.codice, paese ?? "");
      setS({ tipo: "consegnato", comprato });
    } catch (e) {
      setErrore(messaggio(e));
    }
    setOccupato(false);
  }

  const avviso = errore && (
    <p
      role="alert"
      className="mt-5 rounded-tag bg-crema px-4 py-3 text-center font-bold leading-snug text-inchiostro"
    >
      {errore}
    </p>
  );

  if (s.tipo === "qr")
    return (
      <MostraQr
        key={s.qr}
        {...s}
        store={store}
        indirizzo={indirizzo(s.qr)}
        onTocca={onQr && (() => onQr(s.qr))}
        onEsito={(esito, tessera) => {
          navigator.vibrate?.(80);
          setS({ tipo: "esito", esito, tessera });
        }}
        onChiudi={(scaduto) => {
          if (scaduto) setErrore("Nessuno ha inquadrato il QR: è scaduto.");
          setS({ tipo: "pronto" });
        }}
      />
    );

  if (s.tipo === "esito") {
    const { tessera: t, esito } = s;
    if (piena(t))
      return (
        <Schermo className="bg-lamina text-inchiostro">
          <h1 className="titolo text-[clamp(2.8rem,16cqw,4.6rem)]">Tessera piena!</h1>
          <p className="mt-4 text-2xl font-semibold leading-tight">Dagli {t.omaggio}.</p>
          <div className="mt-10 w-full">
            <button
              type="button"
              disabled={occupato}
              className={`${pulsante.scuro} w-full !min-h-20 !text-xl`}
              onClick={() => consegna(t, esito === "piena")}
            >
              Omaggio consegnato
            </button>
            <button
              type="button"
              disabled={occupato}
              className={`${pulsante.lineaScura} mt-3 w-full !min-h-14`}
              onClick={() => setS({ tipo: "pronto" })}
            >
              Lo ritira un&apos;altra volta
            </button>
          </div>
          {avviso}
        </Schermo>
      );
    if (esito === "gia-oggi")
      return (
        <Schermo className="bg-crema text-inchiostro">
          <h1 className="titolo text-[clamp(2.4rem,13cqw,3.6rem)]">Ha già la toppa di oggi</h1>
          <p className="mt-4 text-xl font-medium leading-snug">Se ne prende una al giorno.</p>
          <button
            type="button"
            className={`${pulsante.scuro} mt-10 w-full !min-h-20 !text-xl`}
            onClick={() => setS({ tipo: "pronto" })}
          >
            Ho capito
          </button>
        </Schermo>
      );
    return <Data tessera={t} onAvanti={() => setS({ tipo: "pronto" })} />;
  }

  if (s.tipo === "consegnato")
    return (
      <Schermo className="bg-crema text-inchiostro">
        <h1 className="titolo text-[clamp(2rem,12.4cqw,3.6rem)]">Omaggio consegnato</h1>
        <p className="mt-4 text-xl font-medium leading-snug">
          {s.comprato
            ? "La tessera riparte da zero. Se oggi ha comprato, dagli la prima toppa."
            : "La tessera riparte da zero."}
        </p>
        <button
          type="button"
          className={`${pulsante.scuro} mt-10 w-full !min-h-20 !text-xl`}
          onClick={() => setS({ tipo: "pronto" })}
        >
          Avanti
        </button>
      </Schermo>
    );

  return (
    <Telo className="flex flex-col items-center">
      <Impuntura className="mt-5 w-full shrink-0" />
      <div className="flex w-full max-w-md flex-1 flex-col items-center justify-evenly px-5 py-6 text-center [container-type:inline-size]">
        {paese ? (
          <div>
            <Cartello nome={paese} className="text-3xl" />
            {!paeseOggi && (
              <button
                type="button"
                className="mx-auto mt-3 block min-h-11 font-semibold text-lamina underline underline-offset-4"
                onClick={() => setScelto(null)}
              >
                Cambia paese
              </button>
            )}
          </div>
        ) : null}

        {paese ? (
          <button type="button" className="bottone-jeans" disabled={occupato} onClick={nuovaToppa}>
            <svg viewBox="0 0 200 200" className="absolute inset-0" aria-hidden="true">
              <defs>
                <path id="giro-su" d="M23 100 a77 77 0 0 1 154 0" />
                <path id="giro-giu" d="M15 100 a85 85 0 0 0 170 0" />
              </defs>
              <text fontSize="11.5" fontWeight="700" letterSpacing="1.6" fill="#3a270a">
                <textPath href="#giro-su" startOffset="50%" textAnchor="middle">
                  MASTROSIMINI
                </textPath>
                <textPath href="#giro-giu" startOffset="50%" textAnchor="middle">
                  STREET SHOP
                </textPath>
              </text>
            </svg>
            <span className="titolo relative text-[clamp(2.6rem,14cqw,3.9rem)] [text-shadow:0_1px_0_#ffe9bd]">
              Nuova
              <br />
              toppa
            </span>
          </button>
        ) : (
          <div className="w-full">
            <h1 className="titolo text-4xl">Dove siete oggi?</h1>
            <div className="mt-6 grid grid-cols-2 gap-3">
              {MARKETS.map((m) => (
                <button
                  key={m.slug}
                  type="button"
                  className={`${pulsante.linea} !min-h-20 !border-crema/40 !px-2 !text-crema`}
                  onClick={() => setScelto(m.town)}
                >
                  {m.town}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="w-full">
          {paese && (
            <p className="text-xl font-medium leading-snug text-crema">
              Premi dopo ogni acquisto, o se il cliente ha la tessera piena.
            </p>
          )}
          {avviso}
        </div>
      </div>
    </Telo>
  );
}

function Schermo({ children, className }: { children: React.ReactNode; className: string }) {
  return (
    <main
      data-tutto-schermo
      className={`grid min-h-[calc(100*var(--svh,1svh))] place-items-center px-6 py-8 text-center ${className}`}
    >
      <div
        className="flex w-full max-w-md flex-col items-center [container-type:inline-size]"
        role="status"
      >
        {children}
      </div>
    </main>
  );
}

/** Toppa data: si legge al volo e dopo qualche secondo si torna da soli al pulsante. */
function Data({ tessera, onAvanti }: { tessera: Tessera; onAvanti: () => void }) {
  const avanti = useEffectEvent(onAvanti);
  useEffect(() => {
    const id = setTimeout(() => avanti(), 7000);
    return () => clearTimeout(id);
  }, []);
  return (
    <Schermo className="bg-lamina text-inchiostro">
      <Toppa paese={tessera.toppe[tessera.toppe.length - 1].paese} className="posata w-3/5" />
      <h1 className="titolo mt-5 text-[clamp(3.2rem,18cqw,5rem)]">Fatto!</h1>
      <p className="mt-3 text-2xl font-semibold">
        Toppa {tessera.toppe.length} di {tessera.servono}
      </p>
      <button
        type="button"
        className={`${pulsante.scuro} mt-8 w-full !min-h-20 !text-xl`}
        onClick={onAvanti}
      >
        Avanti
      </button>
    </Schermo>
  );
}

function MostraQr({
  qr,
  secondi,
  store,
  indirizzo,
  onTocca,
  onEsito,
  onChiudi,
}: {
  qr: string;
  secondi: number;
  store: StoreBanco;
  indirizzo: string;
  onTocca?: () => void;
  onEsito: (esito: Esito, tessera: Tessera) => void;
  onChiudi: (scaduto: boolean) => void;
}) {
  const esito = useEffectEvent(onEsito);
  const chiudi = useEffectEvent(onChiudi);

  // chiede all'archivio se il cliente l'ha inquadrato
  useEffect(() => {
    let vivo = true;
    let id: ReturnType<typeof setTimeout>;
    const guarda = async () => {
      try {
        const r = await store.stato(qr);
        if (!vivo) return;
        if (r.stato === "usato") return esito(r.esito, r.tessera);
        if (r.stato === "scaduto") return chiudi(true);
      } catch {
        /* rete ballerina: si riprova al giro dopo */
      }
      if (vivo) id = setTimeout(guarda, 1300);
    };
    id = setTimeout(guarda, 1300);
    return () => {
      vivo = false;
      clearTimeout(id);
    };
  }, [qr, store]);

  // lo schermo non deve spegnersi mentre il cliente tira fuori il telefono
  useEffect(() => {
    let blocco: WakeLockSentinel | undefined;
    let vivo = true;
    navigator.wakeLock
      ?.request("screen")
      .then((b) => {
        if (vivo) blocco = b;
        else void b.release();
      })
      .catch(() => {});
    return () => {
      vivo = false;
      void blocco?.release();
    };
  }, []);

  const { data, size } = encode(indirizzo, { ecc: "M", border: 0 });
  const moduli = data
    .map((r, y) => r.map((pieno, x) => (pieno ? `M${x} ${y}h1v1h-1z` : "")).join(""))
    .join("");
  const disegno = (
    <svg
      viewBox="-3 -3 106 106"
      className="w-full"
      role="img"
      aria-label="QR da far inquadrare al cliente"
    >
      <defs>
        {/* l'impuntura intorno al QR si scuce man mano che passano i due minuti */}
        <mask id="tempo" maskUnits="userSpaceOnUse" x="-3" y="-3" width="106" height="106">
          <rect
            x="0"
            y="0"
            width="100"
            height="100"
            rx="5"
            fill="none"
            stroke="#fff"
            strokeWidth="5"
            pathLength="1"
            strokeDasharray="1 1"
            className="scuci"
            style={{ animationDuration: `${secondi}s` }}
          />
        </mask>
      </defs>
      <rect
        x="0"
        y="0"
        width="100"
        height="100"
        rx="5"
        fill="none"
        stroke="#8a6414"
        strokeWidth="1.7"
        strokeDasharray="4 2.2"
        strokeLinecap="round"
        mask="url(#tempo)"
      />
      <path
        transform={`translate(8 8) scale(${84 / size})`}
        d={moduli}
        fill="#0c0c0c"
        shapeRendering="crispEdges"
      />
    </svg>
  );

  return (
    <main
      data-tutto-schermo
      className="flex min-h-[calc(100*var(--svh,1svh))] flex-col items-center justify-evenly bg-[#fffdf8] px-5 py-6 text-center text-inchiostro"
    >
      <div className="w-full max-w-md [container-type:inline-size]">
        <h1 className="titolo text-[clamp(1.9rem,9cqw,2.8rem)]">Fallo inquadrare al cliente</h1>
      </div>
      {onTocca ? (
        <button
          type="button"
          onClick={onTocca}
          className="w-full max-w-sm"
          aria-label="Inquadra il QR"
        >
          {disegno}
        </button>
      ) : (
        <div className="w-full max-w-sm">{disegno}</div>
      )}
      <button
        type="button"
        className={`${pulsante.lineaScura} w-full max-w-sm !min-h-16`}
        onClick={() => onChiudi(false)}
      >
        Annulla
      </button>
    </main>
  );
}
