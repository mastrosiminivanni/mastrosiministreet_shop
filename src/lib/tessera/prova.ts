/**
 * Modalità prova: stesse regole di supabase/tessera.sql, ma tutto resta in questo browser.
 * Serve per far vedere come funziona (e ai test) senza toccare l'archivio vero.
 */
import { isoGiorno, romeNow } from "@/lib/market";
import type {
  Esito,
  RegoleTessera,
  Risposta,
  StoreBanco,
  StoreCliente,
  StorePannello,
  Tessera,
} from "./regole";

type RigaToppa = {
  id: string;
  paese: string;
  giorno: string;
  creata: string;
  annullata: string | null;
  usata: boolean;
};
type RigaTessera = {
  codice: string;
  creata: string;
  toppe: RigaToppa[];
  omaggi: { paese: string | null; consegnato: string }[];
};
type RigaQr = {
  qr: string;
  paese: string;
  scade: number;
  ricevuta?: string;
  esito?: Esito;
  codice?: string;
};
type Archivio = { tessere: RigaTessera[]; qr: RigaQr[]; regole: RegoleTessera };

const CHIAVE = "ms-tessera-prova";
const SECONDI = 120;
let memoria: Archivio | null = null; // se il browser non lascia salvare, almeno finché la pagina è aperta

function leggi(): Archivio {
  try {
    const s = localStorage.getItem(CHIAVE);
    if (s) return JSON.parse(s);
  } catch {
    /* si usa la memoria */
  }
  return memoria ?? { tessere: [], qr: [], regole: { servono: 6, omaggio: "un omaggio" } };
}
function scrivi(a: Archivio) {
  memoria = a;
  try {
    localStorage.setItem(CHIAVE, JSON.stringify(a));
  } catch {
    /* resta in memoria */
  }
}

const LETTERE = "CDFHJKMNPQRTVWXY34679";
const aCaso = (n: number) =>
  Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => LETTERE[b % LETTERE.length]).join(
    "",
  );
const attive = (t: RigaTessera) => t.toppe.filter((p) => !p.annullata && !p.usata);

function pubblica(t: RigaTessera, r: RegoleTessera): Tessera {
  return {
    codice: t.codice,
    ...r,
    ritirati: t.omaggi.length,
    toppe: attive(t).map(({ paese, giorno }) => ({ paese, giorno })),
  };
}

export const storeProva: StoreCliente & StoreBanco & StorePannello = {
  async leggi(codice) {
    const a = leggi();
    const t = a.tessere.find((x) => x.codice === codice);
    return t ? pubblica(t, a.regole) : null;
  },
  async timbra(qr, ricevuta, codice): Promise<Risposta> {
    const a = leggi();
    const q = a.qr.find((x) => x.qr === qr);
    if (!q) return { esito: "non-valido" };
    if (q.esito) {
      const t = a.tessere.find((x) => x.codice === q.codice);
      return q.ricevuta === ricevuta && t
        ? { esito: q.esito, tessera: pubblica(t, a.regole) }
        : { esito: "usato" };
    }
    if (q.scade < Date.now()) return { esito: "scaduto" };
    let t = a.tessere.find((x) => x.codice === codice);
    if (codice && !t) return { esito: "sconosciuta" };
    if (!t) {
      t = { codice: aCaso(6), creata: new Date().toISOString(), toppe: [], omaggi: [] };
      a.tessere.unshift(t);
    }
    const giorno = isoGiorno(romeNow());
    let esito: Esito = "ok";
    if (attive(t).length >= a.regole.servono) esito = "piena";
    else if (t.toppe.some((p) => p.giorno === giorno && !p.annullata)) esito = "gia-oggi";
    else
      t.toppe.push({
        id: crypto.randomUUID(),
        paese: q.paese,
        giorno,
        creata: new Date().toISOString(),
        annullata: null,
        usata: false,
      });
    Object.assign(q, { ricevuta, esito, codice: t.codice });
    scrivi(a);
    return { esito, tessera: pubblica(t, a.regole) };
  },
  async nuovoQr(paese) {
    const a = leggi();
    const qr = aCaso(10);
    // il QR di prima, se nessuno l'ha usato, non vale più
    a.qr = [...a.qr.filter((q) => q.esito), { qr, paese, scade: Date.now() + SECONDI * 1000 }];
    scrivi(a);
    return { qr, secondi: SECONDI };
  },
  async stato(qr) {
    const a = leggi();
    const q = a.qr.find((x) => x.qr === qr);
    const t = q?.esito && a.tessere.find((x) => x.codice === q.codice);
    if (q?.esito && t) return { stato: "usato", esito: q.esito, tessera: pubblica(t, a.regole) };
    return { stato: q && q.scade > Date.now() ? "attesa" : "scaduto" };
  },
  async consegna(codice, paese) {
    const a = leggi();
    const t = a.tessere.find((x) => x.codice === codice);
    if (!t || attive(t).length < a.regole.servono) throw new Error("La tessera non è piena.");
    for (const p of attive(t)) p.usata = true;
    t.omaggi.push({ paese, consegnato: new Date().toISOString() });
    scrivi(a);
    return pubblica(t, a.regole);
  },
  async elenco() {
    return leggi().tessere;
  },
  async annulla(id) {
    const a = leggi();
    const p = a.tessere.flatMap((t) => t.toppe).find((x) => x.id === id);
    if (p && !p.usata) p.annullata = new Date().toISOString();
    scrivi(a);
  },
  async leggiRegole() {
    return leggi().regole;
  },
  async salvaRegole(regole) {
    scrivi({ ...leggi(), regole });
  },
};
