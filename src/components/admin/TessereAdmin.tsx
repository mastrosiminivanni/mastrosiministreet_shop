"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { getSupabase } from "@/lib/supabase-client";
import { storeBanco } from "@/lib/tessera/banco";
import { storeProva } from "@/lib/tessera/prova";
import {
  giornoCorto,
  leggiCodice,
  mostraCodice,
  SERVONO_MAX,
  SERVONO_MIN,
  type RegoleTessera,
  type StorePannello,
  type TesseraPannello,
} from "@/lib/tessera/regole";

const testoErrore = (e: unknown) =>
  e instanceof Error ? e.message : "Non riesco a leggere le tessere.";
const attive = (t: TesseraPannello) => t.toppe.filter((p) => !p.annullata && !p.usata);
const ora = (iso: string) =>
  new Intl.DateTimeFormat("it-IT", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Rome",
  }).format(new Date(iso));
const conta = (n: number, uno: string, tanti: string) => `${n} ${n === 1 ? uno : tanti}`;

/** Le tessere dal lato di chi vende: chi deve ritirare l'omaggio, dove tornano di più, e le toppe da annullare. */
export function TessereAdmin({ prova }: { prova: boolean }) {
  const store = useMemo<StorePannello>(
    () => (prova ? storeProva : storeBanco(getSupabase()!)),
    [prova],
  );
  const [tessere, setTessere] = useState<TesseraPannello[] | null>(null);
  const [regole, setRegole] = useState<RegoleTessera | null>(null);
  const [cerca, setCerca] = useState("");
  const [errore, setErrore] = useState("");
  const [esito, setEsito] = useState("");

  const carica = useCallback(async () => {
    try {
      const [t, r] = await Promise.all([store.elenco(), store.leggiRegole()]);
      setTessere(t);
      setRegole(r);
      setErrore("");
    } catch (e) {
      setErrore(testoErrore(e));
    }
  }, [store]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- lo stato cambia solo quando arriva la risposta dell'archivio
    void carica();
  }, [carica]);

  async function annulla(id: string, paese: string) {
    if (!window.confirm(`Annullo questa toppa di ${paese}? Il cliente non la vedrà più.`)) return;
    try {
      await store.annulla(id);
      await carica();
    } catch (e) {
      setErrore(testoErrore(e));
    }
  }

  async function salvaRegole(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const nuove = {
      servono: Number(f.get("servono")),
      omaggio: String(f.get("omaggio")).trim() || "un omaggio",
    };
    setEsito("Salvo…");
    try {
      await store.salvaRegole(nuove);
      setRegole(nuove);
      setEsito("Salvato. Vale subito per tutte le tessere.");
    } catch (err) {
      setEsito(testoErrore(err));
    }
  }

  if (errore)
    return (
      <div className="mt-8">
        <p role="alert" className="font-semibold text-red-400">
          {errore}
        </p>
        <button
          type="button"
          className="mt-3 min-h-11 font-semibold text-oro underline"
          onClick={carica}
        >
          Riprova
        </button>
      </div>
    );
  if (!tessere || !regole) return <p className="mt-8">Leggo le tessere…</p>;

  const pronte = tessere.filter((t) => attive(t).length >= regole.servono);
  const omaggi = tessere.reduce((n, t) => n + t.omaggi.length, 0);
  const perPaese = new Map<string, number>();
  for (const t of tessere)
    for (const p of t.toppe)
      if (!p.annullata) perPaese.set(p.paese, (perPaese.get(p.paese) ?? 0) + 1);
  const paesi = [...perPaese].sort((a, b) => b[1] - a[1]);
  const tornano = tessere.filter((t) => t.toppe.filter((p) => !p.annullata).length > 1).length;
  const filtro =
    leggiCodice(cerca) ??
    cerca
      .toUpperCase()
      .replace(/^MSS-?/, "")
      .trim();
  const elenco = [...pronte, ...tessere.filter((t) => !pronte.includes(t))].filter((t) =>
    t.codice.includes(filtro),
  );

  return (
    <div className="mt-8">
      <p className="text-lg leading-snug">
        {tessere.length === 0
          ? "Ancora nessuna tessera. La prima nasce quando un cliente inquadra il QR del banco."
          : `${conta(tessere.length, "tessera", "tessere")}, ${conta(tornano, "cliente è tornato", "clienti sono tornati")} almeno una volta, ${conta(omaggi, "omaggio consegnato", "omaggi consegnati")}.`}
      </p>

      {paesi.length > 0 && (
        <section aria-labelledby="per-paese" className="mt-8">
          <h2 id="per-paese" className="text-xl font-bold">
            Toppe per paese
          </h2>
          <ul className="mt-3 space-y-2">
            {paesi.map(([paese, n]) => (
              <li key={paese} className="grid grid-cols-[9.5rem_1fr_2.5rem] items-center gap-3">
                <span className="truncate">{paese}</span>
                <span
                  className="h-3 rounded-r-[3px] bg-lamina"
                  style={{ width: `${(n / paesi[0][1]) * 100}%` }}
                />
                <span className="text-right font-bold tabular-nums">{n}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {tessere.length > 0 && (
        <section aria-labelledby="elenco-tessere" className="mt-10">
          <h2 id="elenco-tessere" className="text-xl font-bold">
            Tutte le tessere
          </h2>
          <label htmlFor="cerca-tessera" className="mt-3 block text-sm text-bianco/80">
            Cerca un codice
          </label>
          <input
            id="cerca-tessera"
            value={cerca}
            onChange={(e) => setCerca(e.target.value)}
            autoComplete="off"
            className="mt-1 min-h-12 w-full rounded-tag border border-white/25 bg-nero px-3 text-base uppercase"
          />
          <ul className="mt-4 divide-y divide-white/15 border-y border-white/15">
            {elenco.map((t) => {
              const n = attive(t).length;
              const ultima = t.toppe[t.toppe.length - 1];
              return (
                <li key={t.codice}>
                  <details>
                    <summary className="flex min-h-14 cursor-pointer items-center justify-between gap-3 py-2">
                      <span>
                        <span className="block font-bold">{mostraCodice(t.codice)}</span>
                        {ultima && (
                          <span className="block text-sm text-bianco/80">
                            Ultima: {ultima.paese}, {giornoCorto(ultima.creata)}
                          </span>
                        )}
                      </span>
                      <span
                        className={
                          n >= regole.servono
                            ? "shrink-0 rounded-tag bg-lamina px-3 py-1.5 text-sm font-bold text-inchiostro"
                            : "font-bold tabular-nums"
                        }
                      >
                        {n >= regole.servono ? "Aspetta l'omaggio" : `${n} di ${regole.servono}`}
                      </span>
                    </summary>
                    <ul className="space-y-1 pb-4">
                      {t.toppe.map((p) => (
                        <li key={p.id} className="flex min-h-11 items-center justify-between gap-3">
                          <span className={p.annullata ? "text-bianco/70 line-through" : ""}>
                            {p.paese}, {giornoCorto(p.creata)} alle {ora(p.creata)}
                          </span>
                          {p.annullata ? (
                            <span className="text-sm text-bianco/70">Annullata</span>
                          ) : p.usata ? (
                            <span className="text-sm text-bianco/70">Omaggio ritirato</span>
                          ) : (
                            <button
                              type="button"
                              className="min-h-11 px-2 text-sm font-semibold text-oro underline"
                              onClick={() => annulla(p.id, p.paese)}
                            >
                              Annulla
                            </button>
                          )}
                        </li>
                      ))}
                    </ul>
                  </details>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <form onSubmit={salvaRegole} className="mt-10 space-y-4">
        <h2 className="text-xl font-bold">Regole della tessera</h2>
        <div>
          <label htmlFor="servono" className="block text-sm text-bianco/80">
            Quante toppe per l&apos;omaggio
          </label>
          <select
            id="servono"
            name="servono"
            defaultValue={regole.servono}
            className="mt-1 min-h-12 w-full rounded-tag border border-white/25 bg-nero px-3 text-base"
          >
            {Array.from({ length: SERVONO_MAX - SERVONO_MIN + 1 }, (_, i) => SERVONO_MIN + i).map(
              (n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ),
            )}
          </select>
        </div>
        <div>
          <label htmlFor="omaggio" className="block text-sm text-bianco/80">
            Che cosa ricevono (con l&apos;articolo: &quot;una t-shirt&quot;)
          </label>
          <input
            id="omaggio"
            name="omaggio"
            defaultValue={regole.omaggio}
            maxLength={40}
            className="mt-1 min-h-12 w-full rounded-tag border border-white/25 bg-nero px-3 text-base"
          />
        </div>
        <button
          type="submit"
          className="min-h-12 rounded-tag border-2 border-oro px-5 font-bold text-oro"
        >
          Salva le regole
        </button>
        <p role="status" className="text-sm font-semibold text-oro">
          {esito}
        </p>
      </form>
    </div>
  );
}
