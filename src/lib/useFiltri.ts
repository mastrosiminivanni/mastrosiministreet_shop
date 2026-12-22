import { useMemo, useSyncExternalStore } from "react";
import { REPARTI, type Reparto } from "@/lib/reparti";

export type Ordine = "novita" | "prezzo-asc" | "prezzo-desc";
export type Filtri = {
  reparto: Reparto | "";
  taglia: string;
  prezzo: number;
  ordine: Ordine;
  disponibili: boolean;
};

const EVENTO = "ms-filtri";
const ascolta = (cb: () => void) => {
  window.addEventListener(EVENTO, cb);
  window.addEventListener("popstate", cb);
  return () => {
    window.removeEventListener(EVENTO, cb);
    window.removeEventListener("popstate", cb);
  };
};

export function leggiFiltri(query: string): Filtri {
  const q = new URLSearchParams(query);
  const reparto = q.get("reparto") ?? "";
  const ordine = q.get("ordine") ?? "";
  return {
    reparto: REPARTI.some((r) => r.id === reparto) ? (reparto as Reparto) : "",
    taglia: q.get("taglia") ?? "",
    prezzo: Math.max(0, Number(q.get("prezzo")) || 0),
    ordine: ordine === "prezzo-asc" || ordine === "prezzo-desc" ? ordine : "novita",
    disponibili: q.get("disponibili") === "1",
  };
}

export function scriviFiltri(f: Filtri): string {
  const q = new URLSearchParams();
  if (f.reparto) q.set("reparto", f.reparto);
  if (f.taglia) q.set("taglia", f.taglia);
  if (f.prezzo) q.set("prezzo", String(f.prezzo));
  if (f.ordine !== "novita") q.set("ordine", f.ordine);
  if (f.disponibili) q.set("disponibili", "1");
  const s = q.toString();
  return s ? `?${s}` : "";
}

/**
 * I filtri dello shop stanno nell'indirizzo (/shop/?reparto=giubbotti&taglia=L): aprendo un capo e tornando indietro
 * restano dov'erano, e un elenco filtrato si può mandare in chat o mettere nelle storie.
 * La pagina è statica: il server disegna l'elenco intero, i filtri si applicano appena la pagina è attiva.
 */
export function useFiltri(): [Filtri, (cambi: Partial<Filtri>) => void] {
  const query = useSyncExternalStore(
    ascolta,
    () => window.location.search,
    () => "",
  );
  const filtri = useMemo(() => leggiFiltri(query), [query]);
  const cambia = (cambi: Partial<Filtri>) => {
    window.history.replaceState(
      null,
      "",
      window.location.pathname + scriviFiltri({ ...filtri, ...cambi }),
    );
    window.dispatchEvent(new Event(EVENTO));
  };
  return [filtri, cambia];
}
