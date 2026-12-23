"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { INSTAGRAM_URL } from "@/data/markets";
import { asset } from "@/lib/asset";
import {
  alUltimoAcquisto,
  giornoCorto,
  leggiCodice,
  leggiIndirizzo,
  mancanoToppe,
  mostraCodice,
  piena,
  type Esito,
  type StoreCliente,
  type Tessera,
} from "@/lib/tessera/regole";
import { useTodayStop } from "@/lib/useTodayStop";
import { linkTesto, pulsante } from "@/components/ui/pulsanti";
import { CuciToppa } from "./CuciToppa";
import { CorniceOro, Etichetta, Gesso, GranaGesso, Impuntura, Telo } from "./Stoffa";
import { Toppa } from "./Toppa";

const K_CODICE = "ms-tessera";
const K_SALVATA = "ms-tessera-salvata";
const K_RICEVUTA = "ms-tessera-ricevuta";

/** La memoria del telefono; se è bloccata la pagina funziona lo stesso, ma la tessera va ritrovata con il codice. */
const memoria = {
  leggi: (k: string) => {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  scrivi: (k: string, v: string) => {
    try {
      localStorage.setItem(k, v);
    } catch {
      /* ignora */
    }
  },
};

/** Sempre la stessa per lo stesso QR: se la rete cade a metà, riprovare non fa perdere la toppa. */
function ricevutaPer(qr: string) {
  const [q, r] = memoria.leggi(K_RICEVUTA)?.split(" ") ?? [];
  if (q === qr && r) return r;
  const nuova = crypto.randomUUID();
  memoria.scrivi(K_RICEVUTA, `${qr} ${nuova}`);
  return nuova;
}

const AVVISI: Partial<Record<Esito | "rete" | "persa", { titolo: string; testo: string }>> = {
  "gia-oggi": {
    titolo: "La toppa di oggi c'è già",
    testo: "Vale una toppa al giorno. La prossima al prossimo mercato.",
  },
  usato: { titolo: "Questo QR è già stato usato", testo: "Fattene mostrare uno nuovo al banco." },
  scaduto: {
    titolo: "Questo QR è scaduto",
    testo: "Dura due minuti. Fattene mostrare uno nuovo al banco.",
  },
  "non-valido": {
    titolo: "Questo QR non è valido",
    testo: "Inquadra quello che ti mostrano al banco dopo l'acquisto.",
  },
  sconosciuta: {
    titolo: "Non trovo questa tessera",
    testo: "Controlla il codice: sono sei tra lettere e numeri.",
  },
  persa: {
    titolo: "Non trovo questa tessera",
    testo: "Controlla il codice: sono sei tra lettere e numeri.",
  },
  rete: { titolo: "Non c'è rete", testo: "Riprova tra un attimo." },
};

type Fase = "carico" | "vuota" | "scelta" | "codice" | "cucio" | "tessera";

type Salvata = "no" | "si" | "copiata" | "a mano";
const TESTO_SALVATA: Record<Exclude<Salvata, "no">, string> = {
  si: "Tessera salvata.",
  copiata: "Link copiato: incollalo in una chat con te stesso.",
  "a mano": "Fai uno screenshot: con il codice in alto la riapri da qualsiasi telefono.",
};

/** Rotazioni un po' storte, come cucite a mano. */
const GIRI = [-6, 5, 4, -5, -3, 6, -4, 3];

export function TesseraCliente({
  store,
  hash,
  onHashLetto,
}: {
  store: StoreCliente;
  /** quello che c'è dopo il # nell'indirizzo */
  hash: string;
  /** il QR vale una volta: va tolto dall'indirizzo, così ricaricare non dà errore */
  onHashLetto?: () => void;
}) {
  const [fase, setFase] = useState<Fase>("carico");
  const [tessera, setTessera] = useState<Tessera | null>(null);
  const [avviso, setAvviso] = useState<keyof typeof AVVISI | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const [salvata, setSalvata] = useState<Salvata>("no");
  const [appenaPosata, setAppenaPosata] = useState(false);
  const [ritirato, setRitirato] = useState(false);
  const posti = useRef<(HTMLElement | null)[]>([]);

  const mostra = useCallback((t: Tessera) => {
    memoria.scrivi(K_CODICE, t.codice);
    setTessera(t);
    setSalvata(memoria.leggi(K_SALVATA) === t.codice ? "si" : "no");
  }, []);

  /** Usa il QR del banco sulla tessera `codice`, o su una nuova. */
  const timbra = useCallback(
    async (q: string, codice: string | null) => {
      setAvviso(null);
      setQr(q);
      try {
        const { esito, tessera: t } = await store.timbra(q, ricevutaPer(q), codice);
        if (t) mostra(t);
        if (esito === "ok") {
          setQr(null);
          setRitirato(false);
          return setFase("cucio");
        }
        if (esito === "sconosciuta") {
          setAvviso(esito);
          return setFase("codice");
        }
        setQr(null);
        if (esito !== "piena") setAvviso(esito);
        if (t) return setFase("tessera");
        const mia = codice && (await store.leggi(codice));
        if (mia) mostra(mia);
        setFase(mia ? "tessera" : "vuota");
      } catch {
        setAvviso("rete");
        setFase(codice ? "carico" : "scelta");
      }
    },
    [store, mostra],
  );

  // All'apertura: un QR da usare, una tessera da riaprire, o quella che il telefono già conosce
  const letto = useRef<string | null>(null);
  useEffect(() => {
    // tolto il QR dall'indirizzo il # resta vuoto: non è una nuova apertura
    if (letto.current === hash || (letto.current !== null && !hash)) return;
    letto.current = hash;
    const { qr: q, codice } = leggiIndirizzo(hash);
    const mio = codice ?? leggiCodice(memoria.leggi(K_CODICE) ?? "");
    if (q || codice) onHashLetto?.();
    void (async () => {
      if (q) {
        if (mio) return timbra(q, mio);
        setQr(q);
        return setFase("scelta");
      }
      if (!mio) return setFase("vuota");
      try {
        const t = await store.leggi(mio);
        if (t) mostra(t);
        else if (codice) setAvviso("persa");
        setFase(t ? "tessera" : codice ? "codice" : "vuota");
      } catch {
        setAvviso("rete");
      }
    })();
  }, [hash, store, timbra, mostra, onHashLetto]);

  // A tessera piena si aspetta che il banco consegni l'omaggio, e la pagina se ne accorge da sola
  const codicePieno = fase === "tessera" && tessera && piena(tessera) ? tessera.codice : null;
  const ritiratiPrima = tessera?.ritirati ?? 0;
  useEffect(() => {
    if (!codicePieno) return;
    const id = setInterval(async () => {
      if (document.hidden) return;
      const t = await store.leggi(codicePieno).catch(() => null);
      if (t && t.ritirati > ritiratiPrima) {
        setTessera(t);
        setRitirato(true);
      }
    }, 3000);
    return () => clearInterval(id);
  }, [codicePieno, ritiratiPrima, store]);

  async function apriCodice(codice: string) {
    if (qr) return timbra(qr, codice);
    try {
      const t = await store.leggi(codice);
      if (!t) return setAvviso("persa");
      setAvviso(null);
      mostra(t);
      setFase("tessera");
    } catch {
      setAvviso("rete");
    }
  }

  async function salva() {
    if (!tessera) return;
    const url = `${window.location.origin}${asset("/tessera/")}#t=${tessera.codice}`;
    const testo = `La mia tessera Mastrosimini Street Shop (${mostraCodice(tessera.codice)})`;
    let copiata = false;
    try {
      if (!navigator.share) throw new Error("condivisione non disponibile");
      await navigator.share({ title: "Tessera Mastrosimini", text: testo, url });
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return; // ha chiuso senza salvare
      try {
        await navigator.clipboard.writeText(`${testo}: ${url}`);
        copiata = true;
      } catch {
        return setSalvata("a mano");
      }
    }
    memoria.scrivi(K_SALVATA, tessera.codice);
    setSalvata(copiata ? "copiata" : "si");
  }

  const cucendo = fase === "cucio" && tessera;
  const ultima = tessera ? tessera.toppe.length - 1 : -1;
  const a = avviso && AVVISI[avviso];

  return (
    <Telo className="flex flex-col">
      <header className="shrink-0 pt-4 text-center">
        <Etichetta>
          <span
            className="text-[0.95rem] font-semibold leading-none text-lamina"
            data-clarity-mask="true"
          >
            {tessera ? mostraCodice(tessera.codice) : "Street Shop"}
          </span>
        </Etichetta>
        <Impuntura className="mt-3" />
      </header>

      <div className="mx-auto flex w-full max-w-md flex-1 flex-col px-5 pb-6 pt-4">
        {a && (
          <div role="alert" className="compare mb-5 rounded-tag bg-crema p-4 text-inchiostro">
            <p className="font-bold leading-tight">{a.titolo}</p>
            <p className="mt-1 text-[0.95rem] leading-snug">
              {avviso === "rete" && qr
                ? "La toppa non è persa: riprova entro due minuti."
                : a.testo}
            </p>
            {avviso === "rete" && (
              <button
                type="button"
                className={`${pulsante.scuro} mt-3 w-full`}
                onClick={() =>
                  qr
                    ? timbra(qr, leggiCodice(memoria.leggi(K_CODICE) ?? ""))
                    : window.location.reload()
                }
              >
                Riprova
              </button>
            )}
          </div>
        )}

        {fase === "carico" && !a && (
          <p role="status" className="my-auto text-center text-crema/80">
            Apro la tessera…
          </p>
        )}

        {fase === "vuota" && <Vuota onCodice={() => setFase("codice")} />}

        {fase === "scelta" && qr && (
          <div className="my-auto">
            <h1 className="titolo text-[2.6rem]">È la tua prima toppa?</h1>
            <p className="mt-3 text-lg leading-snug text-crema/85">
              A ogni acquisto ne cuciamo una. Quando la tessera è piena c&apos;è un omaggio.
            </p>
            <button
              type="button"
              className={`${pulsante.pieno} mt-8 w-full !min-h-16 text-lg`}
              onClick={() => timbra(qr, null)}
            >
              Sì, è la prima
            </button>
            <button
              type="button"
              className={`${pulsante.linea} mt-3 w-full !min-h-16 !border-crema/40 !text-crema`}
              onClick={() => setFase("codice")}
            >
              No, ho già la tessera
            </button>
          </div>
        )}

        {fase === "codice" && (
          <FormCodice
            onApri={apriCodice}
            onIndietro={() => {
              setAvviso(null);
              setFase(qr ? "scelta" : "vuota");
            }}
          />
        )}

        {tessera && (fase === "tessera" || cucendo) && (
          <>
            <h1 className="titolo text-center text-[2.1rem]" aria-live="polite">
              {ritirato
                ? "Omaggio ritirato!"
                : piena(tessera) && !cucendo
                  ? "Tessera piena!"
                  : mancanoToppe(tessera)}
            </h1>
            <p className="mt-2 text-center text-[1.05rem] leading-snug text-crema/85">
              {ritirato
                ? "La tessera riparte da capo. Al prossimo mercato!"
                : piena(tessera) && !cucendo
                  ? `Ritira ${tessera.omaggio} al banco.`
                  : `${alUltimoAcquisto(tessera.servono)} ti aspetta ${tessera.omaggio}.`}
            </p>

            <GranaGesso />
            <div
              className={`relative mx-auto w-full ${piena(tessera) && !cucendo ? "my-7" : "mt-3"}`}
              style={{
                maxWidth: `calc(${Math.round(105 / Math.ceil(tessera.servono / 2))} * var(--svh, 1svh))`,
                minWidth: "min(100%, 15rem)",
              }}
            >
              {piena(tessera) && !cucendo && <CorniceOro />}
              <ul aria-label="Le tue toppe" className="grid grid-cols-2 gap-x-4">
                {Array.from({ length: tessera.servono }, (_, i) => {
                  const p = tessera.toppe[i];
                  const inArrivo = cucendo && i === ultima;
                  return (
                    <li key={i} className="text-center">
                      <div
                        ref={(el) => {
                          posti.current[i] = el;
                        }}
                        data-giro={GIRI[i]}
                        style={{ rotate: `${GIRI[i]}deg` }}
                        className={`grid aspect-square place-items-center ${p && !inArrivo && i === ultima && appenaPosata ? "posata" : ""}`}
                      >
                        {p && !inArrivo ? (
                          <Toppa paese={p.paese} className="w-full" />
                        ) : (
                          <Gesso>
                            {i === tessera.servono - 1 && (
                              <span className="px-4 text-[0.95rem] font-semibold leading-tight text-crema/90">
                                Omaggio
                              </span>
                            )}
                          </Gesso>
                        )}
                      </div>
                      <span className="block h-5 text-sm leading-5 text-crema/80">
                        {p && !inArrivo && <time dateTime={p.giorno}>{giornoCorto(p.giorno)}</time>}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>

            {fase === "tessera" && !piena(tessera) && (
              <div className="mt-4">
                {salvata !== "no" ? (
                  <p role="status" className="text-center text-[0.95rem] text-crema/80">
                    {TESTO_SALVATA[salvata]}{" "}
                    <button type="button" className={`${linkTesto} !text-lamina`} onClick={salva}>
                      Salvala di nuovo
                    </button>
                  </p>
                ) : (
                  <>
                    <button type="button" className={`${pulsante.pieno} w-full`} onClick={salva}>
                      Salva la tessera
                    </button>
                    <p className="mt-2 text-center text-[0.95rem] leading-snug text-crema/80">
                      Mandala a te stesso in chat, o fai uno screenshot: con il codice la riapri da
                      qualsiasi telefono.
                    </p>
                  </>
                )}
              </div>
            )}
          </>
        )}

        {(fase === "tessera" || fase === "vuota") && <Prossima />}
      </div>

      {cucendo && (
        <CuciToppa
          paese={tessera.toppe[ultima].paese}
          arrivo={() => posti.current[ultima]}
          onFinita={() => {
            setAppenaPosata(true);
            setFase("tessera");
          }}
        />
      )}
    </Telo>
  );
}

function Vuota({ onCodice }: { onCodice: () => void }) {
  return (
    <div className="my-auto text-center">
      <div className="mx-auto flex max-w-xs justify-center" aria-hidden="true">
        <Toppa paese="Putignano" className="-mr-5 w-2/5 -rotate-12" />
        <Toppa paese="Polignano" className="z-10 w-2/5" />
        <Toppa paese="Noci" className="-ml-5 w-2/5 rotate-12" />
      </div>
      <h1 className="titolo mt-6 text-[2.4rem]">Un acquisto, una toppa</h1>
      <p className="mt-3 text-lg leading-snug text-crema/85">
        Compra al furgone e inquadra il QR che ti mostrano al banco: la tessera nasce da sola, senza
        registrarti.
      </p>
      <button
        type="button"
        className={`${pulsante.linea} mt-7 w-full !border-crema/40 !text-crema`}
        onClick={onCodice}
      >
        Ho già una tessera
      </button>
    </div>
  );
}

function FormCodice({
  onApri,
  onIndietro,
}: {
  onApri: (codice: string) => void;
  onIndietro: () => void;
}) {
  const [testo, setTesto] = useState("");
  const codice = leggiCodice(testo);
  return (
    <form
      className="my-auto"
      onSubmit={(e) => {
        e.preventDefault();
        if (codice) onApri(codice);
      }}
    >
      <h1 className="titolo text-[2.4rem]">Scrivi il tuo codice</h1>
      <p id="aiuto-codice" className="mt-3 text-lg leading-snug text-crema/85">
        È sull&apos;etichetta in alto della tua tessera, dopo MSS.
      </p>
      <label htmlFor="codice" className="sr-only">
        Codice della tessera
      </label>
      <input
        id="codice"
        value={testo}
        onChange={(e) => setTesto(e.target.value)}
        aria-describedby="aiuto-codice"
        autoCapitalize="characters"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        maxLength={14}
        placeholder="K7P4QX"
        className="mt-6 min-h-16 w-full rounded-tag bg-crema px-4 text-center text-3xl font-bold uppercase tracking-[0.12em] text-inchiostro placeholder:text-inchiostro/35"
      />
      <button
        type="submit"
        disabled={!codice}
        className={`${pulsante.pieno} mt-3 w-full !min-h-16 text-lg disabled:opacity-50`}
      >
        Apri la tessera
      </button>
      <button
        type="button"
        className={`${linkTesto} mx-auto mt-4 block min-h-11 !text-lamina`}
        onClick={onIndietro}
      >
        Indietro
      </button>
    </form>
  );
}

/** Dove tornare per la prossima toppa. */
function Prossima() {
  const stop = useTodayStop();
  return (
    <nav aria-label="Altro" className="mt-auto pt-6 text-center text-[0.95rem] text-crema/85">
      {stop && (
        <p>
          {stop.next.breve} siamo a{" "}
          <a href={asset("/dove-siamo/")} className={`${linkTesto} !text-lamina`}>
            {stop.next.town}
          </a>
        </p>
      )}
      <p className="mt-1.5 flex justify-center gap-5">
        <a href={INSTAGRAM_URL} rel="noopener" className={`${linkTesto} !text-lamina`}>
          Seguici su Instagram
        </a>
        <a href={asset("/legal/privacy/")} className={`${linkTesto} !text-lamina`}>
          Privacy
        </a>
      </p>
    </nav>
  );
}
