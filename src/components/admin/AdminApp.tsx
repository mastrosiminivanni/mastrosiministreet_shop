"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { creaStore } from "@/lib/admin/store";
import type { AdminProduct } from "@/lib/admin/types";
import { useModoProva } from "@/lib/useModoProva";
import { FormAccesso, useAccesso } from "./Accesso";
import { ElencoCapi } from "./ElencoCapi";
import { ImpostazioniSito } from "./ImpostazioniSito";
import { NuovoCapoForm } from "./NuovoCapoForm";
import { TessereAdmin } from "./TessereAdmin";

/** Pagina riservata: entra solo chi è abilitato; senza Supabase collegato lavora in "modalità prova". */
export function AdminApp() {
  const modoProva = useModoProva();
  const store = useMemo(() => creaStore(modoProva), [modoProva]);
  const accesso = useAccesso(modoProva);
  const [vista, setVista] = useState<"capi" | "tessere">("capi");
  const [capi, setCapi] = useState<AdminProduct[]>([]);
  const [errore, setErrore] = useState("");

  const carica = useCallback(async () => {
    try {
      setCapi(await store.lista());
      setErrore("");
    } catch (e) {
      setErrore(e instanceof Error ? e.message : "Non riesco a leggere i capi.");
    }
  }, [store]);

  // Primo caricamento dell'elenco quando si entra
  useEffect(() => {
    if (accesso.stato !== "dentro") return;
    let vivo = true;
    store
      .lista()
      .then((l) => vivo && setCapi(l))
      .catch(
        (e) => vivo && setErrore(e instanceof Error ? e.message : "Non riesco a leggere i capi."),
      );
    return () => {
      vivo = false;
    };
  }, [accesso.stato, store]);

  if (accesso.stato !== "dentro") return <FormAccesso accesso={accesso} ritorno="/admin/" />;

  return (
    <div className="mt-6">
      {store.modo === "prova" ? (
        <div className="rounded-tag border-2 border-oro bg-oro/10 p-4 text-sm">
          <p className="font-extrabold uppercase text-oro">Modalità prova</p>
          <p className="mt-1">
            Supabase non è ancora collegato: quello che salvi resta solo in questo browser e{" "}
            <strong>non va sul sito</strong>. Serve per provare come funziona la pagina.
          </p>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-3 text-sm text-bianco/70">
          <span>
            Connesso come <strong className="text-bianco">{accesso.mail}</strong>
          </span>
          <button type="button" className="underline" onClick={accesso.esci}>
            Esci
          </button>
        </div>
      )}

      <div role="group" aria-label="Cosa vuoi gestire" className="mt-6 grid grid-cols-2 gap-2">
        {(["capi", "tessere"] as const).map((v) => (
          <button
            key={v}
            type="button"
            aria-pressed={vista === v}
            onClick={() => setVista(v)}
            className={`min-h-12 rounded-tag border-2 border-oro px-5 font-bold ${vista === v ? "bg-oro text-tinta" : "text-oro"}`}
          >
            {v === "capi" ? "Capi" : "Tessere"}
          </button>
        ))}
      </div>

      {vista === "tessere" && <TessereAdmin prova={store.modo === "prova"} />}
      {/* nascosti, non tolti: un capo scritto a metà non si perde guardando le tessere */}
      <div hidden={vista !== "capi"}>
        <h2 className="titolo mt-8 text-3xl">Nuovo capo</h2>
        <div className="mt-4">
          <NuovoCapoForm store={store} onSalvato={carica} />
        </div>

        <h2 className="titolo mt-14 text-3xl">I tuoi capi</h2>
        <p className="mt-1 mb-4 text-sm text-bianco/70">
          &quot;Pubblica&quot; segna il capo come in vendita. Il collegamento che li mostra sul sito
          pubblico è il prossimo passo.
        </p>
        {errore && (
          <p role="alert" className="mb-3 text-sm font-semibold text-red-400">
            {errore}
          </p>
        )}
        <ElencoCapi store={store} capi={capi} onCambio={carica} />

        <h2 className="titolo mt-14 text-3xl">Impostazioni</h2>
        <div className="mt-4">
          <ImpostazioniSito store={store} />
        </div>
      </div>
    </div>
  );
}
