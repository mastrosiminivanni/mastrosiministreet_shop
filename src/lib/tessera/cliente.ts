import { SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/supabase";
import type { Risposta, StoreCliente, Tessera } from "./regole";

/** Chiama l'archivio senza la libreria completa di Supabase, che su questa pagina sarebbe solo peso. */
async function chiama<T>(funzione: string, dati: object): Promise<T> {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${funzione}`, {
    method: "POST",
    headers: { apikey: SUPABASE_ANON_KEY, "Content-Type": "application/json" },
    body: JSON.stringify(dati),
  });
  if (!r.ok) throw new Error(`${funzione}: ${r.status}`);
  return r.json() as Promise<T>;
}

export const storeCliente: StoreCliente = {
  leggi: (codice) => chiama<Tessera | null>("tessera_leggi", { p_codice: codice }),
  timbra: (qr, ricevuta, codice) =>
    chiama<Risposta>("tessera_timbra", { p_qr: qr, p_ricevuta: ricevuta, p_codice: codice }),
};
