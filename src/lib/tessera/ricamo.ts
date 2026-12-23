/**
 * Il ricamo delle toppe: trasforma un disegno (tracciati SVG in uno spazio 200x200) in punti di filo veri e propri,
 * uno per uno e nell'ordine in cui li cucirebbe una macchina. Le toppe ferme e quella che si cuce dal vivo usano gli stessi punti.
 */
import { TOPPE, type Filo, type Toppa } from "./toppe";

/** Lato dello spazio in cui sono disegnate le toppe. */
export const LATO = 200;

const FILI: Record<Filo, [number, number, number]> = {
  oro: [212, 168, 92],
  oroScuro: [148, 104, 40],
  crema: [232, 224, 208],
  nero: [26, 24, 22],
  grigio: [139, 133, 122],
};

export type Punto = {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  largo: number;
  ombra: string;
  filo: string;
  luce: string;
};
export type Ricamo = { toppa: Toppa; punti: Punto[] };

/** Numeri casuali sempre uguali per la stessa toppa: due disegni della stessa toppa coincidono. */
function casuale(seme: string) {
  let s = 7;
  for (const c of seme) s = (s * 31 + c.charCodeAt(0)) >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const rgb = (c: readonly number[], k: number) =>
  `rgb(${c.map((v) => Math.max(0, Math.min(255, Math.round(v * k)))).join()})`;

/** Un filo prende più o meno luce a seconda di come è girato, come il raso. */
function tinte(filo: Filo, angolo: number, variazione: number) {
  const c = FILI[filo];
  const riflesso = 0.86 + 0.15 * Math.abs(Math.cos(angolo - 0.6)) + variazione;
  const schiarito = c.map(
    (v) => v + (255 - v) * (filo === "nero" ? 0.2 : filo === "crema" ? 0.3 : 0.42),
  );
  return { ombra: rgb(c, 0.42), filo: rgb(c, riflesso), luce: rgb(schiarito, riflesso) };
}

const SCALA_MASCHERA = 2;

/** I pixel coperti da una zona del disegno, già ritagliati sulla sagoma della toppa. */
function maschera(ctx: CanvasRenderingContext2D, sagoma: Path2D, disegna: () => void) {
  const n = LATO * SCALA_MASCHERA;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, n, n);
  ctx.save();
  ctx.scale(SCALA_MASCHERA, SCALA_MASCHERA);
  ctx.clip(sagoma);
  disegna();
  ctx.restore();
  const dati = ctx.getImageData(0, 0, n, n).data;
  return (x: number, y: number) => {
    const px = Math.round(x * SCALA_MASCHERA);
    const py = Math.round(y * SCALA_MASCHERA);
    return px >= 0 && py >= 0 && px < n && py < n && dati[(py * n + px) * 4 + 3] > 127;
  };
}

type Riempi = { filo: Filo; angolo: number; passo: number; lungo: number; largo: number };

/** Riempie una zona con file di punti parallele, avanti e indietro. */
function riempi(
  dentro: (x: number, y: number) => boolean,
  { filo, angolo, passo, lungo, largo }: Riempi,
  rnd: () => number,
  out: Punto[],
) {
  const cos = Math.cos(angolo);
  const sin = Math.sin(angolo);
  const R = LATO * 0.72;
  const C = LATO / 2;
  let riga = 0;
  for (let v = -R; v <= R; v += passo, riga++) {
    const tratti: [number, number][] = [];
    let inizio: number | null = null;
    for (let u = -R; u <= R; u += 0.5) {
      const d = dentro(C + u * cos - v * sin, C + u * sin + v * cos);
      if (d && inizio === null) inizio = u;
      if (!d && inizio !== null) {
        if (u - inizio > 0.8) tratti.push([inizio, u - 0.5]);
        inizio = null;
      }
    }
    const punti: Punto[] = [];
    for (const [a, b] of tratti) {
      // i tratti corti sono un punto solo (raso); quelli lunghi si spezzano, sfalsati da una fila all'altra
      const tagli = [a];
      if (b - a > lungo * 1.6) {
        for (
          let t = a + lungo * (0.35 + ((riga * 0.37) % 1) * 0.65);
          t < b - lungo * 0.3;
          t += lungo
        )
          tagli.push(t + (rnd() - 0.5) * 1.2);
      }
      tagli.push(b);
      for (let i = 0; i < tagli.length - 1; i++) {
        const vv = v + (rnd() - 0.5) * passo * 0.25;
        const [p, q] = [tagli[i], tagli[i + 1]];
        punti.push({
          x1: C + p * cos - vv * sin,
          y1: C + p * sin + vv * cos,
          x2: C + q * cos - vv * sin,
          y2: C + q * sin + vv * cos,
          largo,
          ...tinte(filo, angolo, (rnd() - 0.5) * 0.12),
        });
      }
    }
    if (riga % 2) punti.reverse();
    out.push(...punti);
  }
}

/** Punti messi di traverso lungo una linea: contorni, bordo della toppa, onde. */
function lungoLinea(
  d: string,
  filo: Filo,
  spesso: number,
  passo: number,
  rnd: () => number,
  out: Punto[],
) {
  const linea = document.createElementNS("http://www.w3.org/2000/svg", "path");
  linea.setAttribute("d", d);
  const totale = linea.getTotalLength();
  for (let s = 0; s <= totale; s += passo) {
    const p = linea.getPointAtLength(s);
    const q = linea.getPointAtLength(Math.min(totale, s + 0.6));
    const r = linea.getPointAtLength(Math.max(0, s - 0.6));
    const dir = Math.atan2(q.y - r.y, q.x - r.x) + Math.PI / 2 + 0.16;
    const m = spesso / 2 + (rnd() - 0.5) * 0.5;
    out.push({
      x1: p.x - Math.cos(dir) * m,
      y1: p.y - Math.sin(dir) * m,
      x2: p.x + Math.cos(dir) * m,
      y2: p.y + Math.sin(dir) * m,
      largo: passo * 1.15,
      ...tinte(filo, dir, (rnd() - 0.5) * 0.14),
    });
  }
}

const pronti = new Map<string, Ricamo>();

/** Tutti i punti di una toppa. Si calcola una volta per paese. `famiglia` è il font del sito, per il nome. */
export function ricamo(chiave: string, nome: string, famiglia: string): Ricamo {
  const id = `${chiave}|${nome}`;
  const gia = pronti.get(id);
  if (gia) return gia;
  const toppa = TOPPE[chiave] ?? TOPPE.furgone;
  const rnd = casuale(id);
  const punti: Punto[] = [];
  const tela = document.createElement("canvas");
  tela.width = tela.height = LATO * SCALA_MASCHERA;
  const ctx = tela.getContext("2d", { willReadFrequently: true })!;
  const sagoma = new Path2D(toppa.sagoma);

  riempi(
    maschera(ctx, sagoma, () => ctx.fill(sagoma)),
    { filo: toppa.fondo, angolo: 0.5, passo: 1.75, lungo: 11, largo: 2.1 },
    rnd,
    punti,
  );
  for (const z of toppa.zone) {
    if ("linea" in z) lungoLinea(z.linea, z.filo, z.spesso, 1.35, rnd, punti);
    else {
      const zona = new Path2D(z.d);
      riempi(
        maschera(ctx, sagoma, () => ctx.fill(zona)),
        { filo: z.filo, angolo: z.angolo, passo: 1.4, lungo: 14, largo: 1.7 },
        rnd,
        punti,
      );
    }
  }
  // fascia con il nome del paese
  const [alto, basso] = toppa.fascia;
  riempi(
    maschera(ctx, sagoma, () => ctx.fillRect(0, alto, LATO, basso - alto)),
    { filo: toppa.filoFascia, angolo: Math.PI / 2, passo: 1.4, lungo: 40, largo: 1.7 },
    rnd,
    punti,
  );
  const testo = nome.toUpperCase();
  let corpo = 27;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  do ctx.font = `800 ${--corpo}px ${famiglia}`;
  while (ctx.measureText(testo).width > toppa.largoNome && corpo > 8);
  const scrittura = maschera(ctx, sagoma, () => {
    ctx.font = `800 ${corpo}px ${famiglia}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.fillText(testo, LATO / 2, (alto + basso) / 2 + corpo * 0.35);
  });
  riempi(
    scrittura,
    { filo: toppa.filoNome, angolo: 0, passo: 0.95, lungo: 60, largo: 1.15 },
    rnd,
    punti,
  );
  lungoLinea(toppa.sagoma, toppa.bordo, 11, 1.5, rnd, punti);

  const fatto = { toppa, punti };
  pronti.set(id, fatto);
  return fatto;
}

/** Prepara la tela: stoffa di base e ombra sotto la toppa. `px` è il lato in pixel veri. */
export function stendi(ctx: CanvasRenderingContext2D, r: Ricamo, px: number) {
  const k = px / LATO;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, px, px);
  ctx.setTransform(k, 0, 0, k, 0, 0);
  ctx.lineCap = "round";
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,.75)";
  ctx.shadowBlur = 9 * k;
  ctx.shadowOffsetY = 4 * k;
  ctx.fillStyle = rgb(FILI[r.toppa.fondo], 0.5);
  ctx.lineWidth = 9;
  ctx.lineJoin = "round";
  ctx.strokeStyle = ctx.fillStyle;
  const s = new Path2D(r.toppa.sagoma);
  ctx.fill(s);
  ctx.shadowColor = "transparent";
  ctx.stroke(s);
  ctx.restore();
}

/** Cuce i punti da `da` ad `a` (escluso). */
export function cuci(ctx: CanvasRenderingContext2D, r: Ricamo, da: number, a: number) {
  for (let i = da; i < Math.min(a, r.punti.length); i++) {
    const p = r.punti[i];
    ctx.strokeStyle = p.ombra;
    ctx.lineWidth = p.largo;
    ctx.beginPath();
    ctx.moveTo(p.x1 + 0.3, p.y1 + 0.55);
    ctx.lineTo(p.x2 + 0.3, p.y2 + 0.55);
    ctx.stroke();
    ctx.strokeStyle = p.filo;
    ctx.lineWidth = p.largo * 0.8;
    ctx.beginPath();
    ctx.moveTo(p.x1, p.y1);
    ctx.lineTo(p.x2, p.y2);
    ctx.stroke();
    // riflesso a metà del punto, dove il filo è più alto
    ctx.strokeStyle = p.luce;
    ctx.lineWidth = p.largo * 0.3;
    ctx.beginPath();
    ctx.moveTo(p.x1 * 0.7 + p.x2 * 0.3 - 0.1, p.y1 * 0.7 + p.y2 * 0.3 - 0.2);
    ctx.lineTo(p.x1 * 0.35 + p.x2 * 0.65 - 0.1, p.y1 * 0.35 + p.y2 * 0.65 - 0.2);
    ctx.stroke();
  }
}
