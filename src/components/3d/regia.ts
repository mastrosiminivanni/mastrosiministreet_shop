/**
 * La regia della prima schermata: dato quanto si è scorso (0 = fermo in cima, 1 = fine) dice dove stanno furgone, portiera,
 * luci, camera e capi. Solo numeri, niente 3D: così si prova con i test e la scena si limita a copiarli.
 *
 * Il punto x = 0 è il centro della portiera. I capi escono uno alla volta: su telefono si fermano al centro e poi lasciano
 * il posto al prossimo, su schermi larghi si mettono in fila ai lati della portiera e alla fine si vedono tutti.
 */

const stringi = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v));
const tra = (a: number, b: number, t: number) => a + (b - a) * t;
/** Da 0 a 1 mentre p va da `da` ad `a`, con partenza e arrivo morbidi. */
export function morbido(p: number, da: number, a: number) {
  const t = stringi((p - da) / (a - da));
  return t * t * (3 - 2 * t);
}

/** Il furgone parcheggiato visto di 3/4 (come nell'immagine di partenza) e di fianco, con la portiera al centro. */
const PARCHEGGIATO = { giro: 0.52, xLargo: 2.4, xStretto: 0 };
export const CENTRO_PORTIERA = -0.254; // rispetto al centro del furgone
const INIZIO_USCITA = 0.3;
const FINE_USCITA = 0.95;

export type Schermo = {
  largo: boolean;
  /** larghezza / altezza della scena */
  forma: number;
  /** altezza della scena in pixel */
  alto: number;
  /** quanta parte dell'altezza è libera per il furgone parcheggiato, tra il testo e il pulsante (0-1) */
  spazio: number;
};

export function regiaFurgone(p: number, { largo }: Schermo) {
  const svolta = morbido(p, 0.02, 0.24);
  return {
    svolta,
    x: tra(largo ? PARCHEGGIATO.xLargo : PARCHEGGIATO.xStretto, -CENTRO_PORTIERA, svolta),
    giro: tra(PARCHEGGIATO.giro, 0, svolta),
    portiera: morbido(p, 0.15, 0.36),
    luce: morbido(p, 0.17, 0.32),
    /** i fili di lampadine: prima scendono dall'alto, poi si accendono */
    fili: morbido(p, 0.12, 0.3),
    lampadine: stringi((p - 0.2) / 0.22),
  };
}

const FOV = 38;
const MEZZO_ANGOLO = Math.tan((FOV / 2) * (Math.PI / 180));
/** Metri da far entrare quando il furgone è parcheggiato. L'immagine di partenza ha le stesse misure (globals.css, .palco-poster). */
const PARCHEGGIO = { largo: 7.4, alto: 3.6 };
/** Distanza della camera perché una larghezza (in metri) entri tutta nello schermo. */
export const distanzaPer = (larghezza: number, forma: number) =>
  larghezza / (2 * MEZZO_ANGOLO * forma);

export function regiaCamera(p: number, { largo, forma, alto, spazio }: Schermo) {
  const t = morbido(p, 0.02, 0.32);
  // all'inizio il furgone entra sempre intero (stessa inquadratura dell'immagine di partenza)
  const prima = {
    y: 2.6,
    z: largo
      ? 11.5
      : Math.max(distanzaPer(PARCHEGGIO.largo, forma), distanzaPer(PARCHEGGIO.alto, spazio)),
    guardaY: 1.6,
  };
  // alla fine: su telefono quasi dentro la portiera, su schermi larghi c'è posto per i capi ai lati
  const dopo = largo
    ? { y: 1.75, z: 2.7 + distanzaPer(7.9, Math.min(forma, 1.9)), guardaY: 1.46 }
    : {
        y: 1.55,
        // un capo per volta: deve entrare in larghezza e, sui telefoni bassi, tra la frase in alto e il nome in basso
        z: 2.5 + Math.max(distanzaPer(1.75, forma), distanzaPer(1.62, (alto - INGOMBRI) / alto)),
        guardaY: 1.42,
      };
  return {
    y: tra(prima.y, dopo.y, t),
    z: tra(prima.z, dopo.z, t),
    guardaY: tra(prima.guardaY, dopo.guardaY, t),
    /** da 1 a 0: quanto la scena sta ancora nello spazio lasciato libero dal testo */
    parcheggio: 1 - t,
    /** pixel sotto il centro dello schermo quando i capi escono: su telefono un po' sopra, in basso c'è la barra fissa */
    sposta: largo ? 0 : -26 * t,
  };
}

/** Pixel occupati su telefono da frase, nome del capo e barra fissa in basso. */
const INGOMBRI = 268;

export type PosaCapo = {
  x: number;
  y: number;
  z: number;
  giro: number;
  /** 0 = non c'è ancora, 1 = si vede tutto: chi aspetta il suo turno non spunta dietro a chi sta uscendo */
  presente: number;
  /** 0 = ancora nella penombra del furgone, 1 = fuori, in piena luce */
  fuori: number;
  /** 0 = nascosta, 1 = si leggono nome e prezzo */
  etichetta: number;
};

const DENTRO = { x: 0, y: 1.3, z: -0.35 };

/** Quanti capi stanno in fila su schermi larghi. */
export const IN_FILA = 5;
/** I posti in fila: si riempiono da fuori verso dentro, uno a sinistra e uno a destra; l'ultimo resta davanti alla portiera. */
export function postoLargo(i: number, n: number) {
  const x =
    i === n - 1 && n % 2 === 1
      ? 0
      : (i % 2 === 0 ? -1 : 1) * (Math.floor(n / 2) - Math.floor(i / 2));
  return { x: x * (n % 2 === 1 ? 1.56 : 1.4), z: 2.4 + Math.abs(x) * 0.12, giro: -x * 0.09 };
}

/** Su telefono: quale capo è al centro (può stare a metà tra due). Vicino ai numeri interi rallenta, così il capo si ferma. */
export function capoAlCentro(p: number, n: number) {
  const u = stringi((p - INIZIO_USCITA) / (FINE_USCITA - INIZIO_USCITA)) * n;
  const intero = Math.min(n - 1, Math.floor(u));
  return intero - 1 + morbido(u - intero, 0, 0.62);
}

const NASCOSTO: PosaCapo = { ...DENTRO, giro: 0, presente: 0, fuori: 0, etichetta: 0 };

export function regiaCapo(p: number, i: number, quanti: number, { largo }: Schermo): PosaCapo {
  const n = largo ? Math.min(quanti, IN_FILA) : quanti;
  if (i >= n) return NASCOSTO;
  if (largo) {
    const durata = 0.27;
    const passo = (FINE_USCITA - INIZIO_USCITA - durata) / Math.max(1, n - 1);
    const t = stringi((p - INIZIO_USCITA - i * passo) / durata);
    const posto = postoLargo(i, n);
    // prima viene dritto verso chi guarda, grande, girando su se stesso; poi va al suo posto
    const esce = morbido(t, 0, 0.5);
    const va = morbido(t, 0.46, 1);
    return {
      x: tra(DENTRO.x, posto.x, va),
      y: tra(tra(DENTRO.y, 1.62, esce), 1.4, va),
      z: tra(DENTRO.z, tra(5, posto.z, va), esce),
      giro: posto.giro * va + (1 - stringi((t - 0.05) / 0.57)) ** 2 * Math.PI * 2,
      presente: morbido(t, 0, 0.1),
      fuori: morbido(t, 0.08, 0.34),
      etichetta: morbido(t, 0.88, 1),
    };
  }
  const d = i - capoAlCentro(p, n);
  if (d >= 0) {
    const t = 1 - Math.min(1, d);
    const esce = morbido(t, 0, 1);
    return {
      x: DENTRO.x,
      y: tra(DENTRO.y, 1.42, esce),
      z: tra(DENTRO.z, 2.5, esce),
      giro: (1 - esce) * Math.PI * 2,
      presente: morbido(t, 0, 0.14),
      fuori: morbido(t, 0.1, 0.6),
      etichetta: morbido(t, 0.82, 1),
    };
  }
  const via = Math.min(1.5, -d);
  return {
    x: -via * 1.75,
    y: 1.42 + via * 0.12,
    z: 2.5 + via * 0.5,
    giro: via * 0.75,
    presente: 1,
    fuori: 1,
    etichetta: 1 - morbido(via, 0.05, 0.35),
  };
}
