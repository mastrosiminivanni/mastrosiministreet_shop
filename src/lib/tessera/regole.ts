import { MARKETS } from "@/data/markets";

export type ToppaPresa = { paese: string; /** yyyy-mm-dd */ giorno: string };

export type Tessera = {
  codice: string;
  /** toppe ancora da spendere, dalla più vecchia */
  toppe: ToppaPresa[];
  /** quante ne servono per l'omaggio */
  servono: number;
  omaggio: string;
  /** omaggi già ritirati con questa tessera */
  ritirati: number;
};

/** Come è andata quando si usa il QR del banco. */
export type Esito =
  "ok" | "gia-oggi" | "piena" | "usato" | "scaduto" | "non-valido" | "sconosciuta";
export type Risposta = { esito: Esito; tessera?: Tessera };

export type StatoQr =
  { stato: "attesa" | "scaduto" } | { stato: "usato"; esito: Esito; tessera: Tessera };

/** Quello che serve al telefono di chi compra. */
export interface StoreCliente {
  leggi(codice: string): Promise<Tessera | null>;
  /** `ricevuta` è un codice del telefono: se cade la rete si può chiedere di nuovo senza perdere la toppa. */
  timbra(qr: string, ricevuta: string, codice: string | null): Promise<Risposta>;
}

/** Quello che serve al telefono del banco. */
export interface StoreBanco {
  nuovoQr(paese: string): Promise<{ qr: string; secondi: number }>;
  stato(qr: string): Promise<StatoQr>;
  consegna(codice: string, paese: string): Promise<Tessera>;
}

export type ToppaPannello = {
  id: string;
  paese: string;
  creata: string;
  annullata: string | null;
  usata: boolean;
};
export type TesseraPannello = {
  codice: string;
  creata: string;
  toppe: ToppaPannello[];
  omaggi: { paese: string | null; consegnato: string }[];
};
export type RegoleTessera = { servono: number; omaggio: string };

/** Quello che serve al pannello. */
export interface StorePannello {
  elenco(): Promise<TesseraPannello[]>;
  annulla(idToppa: string): Promise<void>;
  leggiRegole(): Promise<RegoleTessera>;
  salvaRegole(r: RegoleTessera): Promise<void>;
}

export const SERVONO_MIN = 4;
export const SERVONO_MAX = 8;

export const piena = (t: Pick<Tessera, "toppe" | "servono">) => t.toppe.length >= t.servono;

/** Il disegno da usare per un paese: quello del mercato, oppure il furgone per le tappe speciali altrove. */
export const chiaveToppa = (paese: string) =>
  MARKETS.find((m) => m.town === paese)?.slug ?? "furgone";

/** Il nome sulla toppa: quello lungo non ci sta. */
export const nomeSullaToppa = (paese: string) =>
  paese === "Castellana Grotte" ? "Castellana" : paese;

/** Dal codice scritto a mano ("mss-k7p 4qx") a quello dell'archivio; null se non può essere un codice. */
export function leggiCodice(testo: string): string | null {
  const c = testo
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .replace(/^MSS/, "");
  return /^[CDFHJKMNPQRTVWXY34679]{6}$/.test(c) ? c : null;
}
export const mostraCodice = (c: string) => `MSS-${c}`;

/** Cosa c'è dopo il # dell'indirizzo: un QR del banco (#q=…) oppure una tessera salvata (#t=…). */
export function leggiIndirizzo(hash: string): { qr?: string; codice?: string } {
  const p = new URLSearchParams(hash.replace(/^#/, ""));
  const qr = p.get("q")?.toUpperCase();
  const codice = leggiCodice(p.get("t") ?? "");
  return { ...(qr && { qr }), ...(codice && { codice }) };
}

const ORDINALI: Record<number, string> = {
  4: "quarto",
  5: "quinto",
  6: "sesto",
  7: "settimo",
  8: "ottavo",
};
export const alUltimoAcquisto = (n: number) =>
  ORDINALI[n]
    ? `Al${ORDINALI[n].startsWith("o") ? "l'" : " "}${ORDINALI[n]} acquisto`
    : `Dopo ${n} acquisti`;

export const mancanoToppe = (t: Tessera) => {
  const n = t.servono - t.toppe.length;
  return n === 1 ? "Ti manca una toppa" : `Ti mancano ${n} toppe`;
};

export const giornoCorto = (iso: string) =>
  new Intl.DateTimeFormat("it-IT", { day: "numeric", month: "short" }).format(
    new Date(`${iso.slice(0, 10)}T12:00:00`),
  );
