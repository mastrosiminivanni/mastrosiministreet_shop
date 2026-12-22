"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import {
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  DoubleSide,
  MeshBasicMaterial,
  SRGBColorSpace,
  type Group,
  type Mesh,
  type PointLight,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { PORTIERA } from "./portiera";

/** I colori dei capi piegati sugli scaffali: quelli che al banco ci sono davvero (blu, bordeaux, cammello, panna, grigi, neri). */
const STOFFE = [
  "#2b3a55",
  "#5b1f2a",
  "#a8794a",
  "#d9cdb8",
  "#6d6a66",
  "#23211f",
  "#3d4a36",
  "#8c8f94",
  "#c9b28a",
  "#7a3b2a",
];
const RIPIANI = [0.5, 0.98, 1.46, 1.94];
/** Interno, in coordinate del modello (metri). */
const STANZA = { x0: -2.2, x1: 0.72, y0: 0.42, y1: 2.5, z0: -0.92, z1: 0.76 };

/** Numeri "a caso" ma sempre uguali: gli scaffali non cambiano da una visita all'altra. */
function dado(seme: number) {
  let s = seme;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

/**
 * Tutto l'interno in un'unica geometria con la luce già "cotta" nei colori dei vertici: pareti di legno, ripiani con una
 * striscia di luce calda sotto ciascuno, pile di capi piegati. Un solo disegno, nessuna luce da calcolare.
 */
function geometriaInterno() {
  const parti: BufferGeometry[] = [];
  const colore = new Color();
  /** Quanta luce arriva in un punto: sotto ogni ripiano c'è una striscia accesa sul davanti. */
  const luce = (x: number, y: number, z: number) => {
    let l = 0.1;
    for (const r of [...RIPIANI.slice(1), 2.44]) {
      const giu = r - y;
      if (giu > -0.02)
        l += 0.62 * Math.exp(-giu * 3.1) * (0.5 + 0.5 * Math.exp(-Math.abs(z + 0.5) * 1.6));
    }
    return Math.min(1.25, l) * (1 - 0.18 * Math.abs(x - PORTIERA.x0 * 0.16));
  };
  /** Un capo piegato: la piega davanti sporge un po' e prende più luce, sopra e sotto resta in ombra. */
  const piegato = (g: BoxGeometry) => {
    const pos = g.getAttribute("position");
    const forze = new Float32Array(pos.count);
    g.computeBoundingBox();
    const { min, max } = g.boundingBox!;
    for (let i = 0; i < pos.count; i++) {
      const v = (pos.getY(i) - min.y) / (max.y - min.y);
      const inMezzo = 1 - Math.abs(v - 0.5) * 2;
      forze[i] = 0.55 + 0.6 * inMezzo;
      if (pos.getZ(i) > max.z - 1e-4) pos.setZ(i, max.z - 0.022 * (1 - inMezzo));
    }
    return { g, forze };
  };
  const aggiungi = (
    g: BufferGeometry,
    tinta: string,
    forza = 1,
    accesa = false,
    forze?: Float32Array,
  ) => {
    const pos = g.getAttribute("position");
    const nor = g.getAttribute("normal");
    const c = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      colore.set(tinta);
      if (!accesa) {
        // le facce rivolte in alto prendono più luce, quelle sotto quasi niente
        const verso = (0.72 + 0.28 * nor.getY(i)) * (forze?.[i] ?? 1);
        colore.multiplyScalar(luce(pos.getX(i), pos.getY(i), pos.getZ(i)) * verso * forza);
      }
      c.set([colore.r, colore.g, colore.b], i * 3);
    }
    g.setAttribute("color", new BufferAttribute(c, 3));
    g.deleteAttribute("uv");
    parti.push(g);
  };
  const scatola = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    fette: [number, number, number] = [1, 1, 1],
  ) => new BoxGeometry(w, h, d, ...fette).translate(x, y, z);

  const { x0, x1, y0, y1, z0, z1 } = STANZA;
  const cx = (x0 + x1) / 2;
  const w = x1 - x0;
  const legno = "#b98a55";
  // pareti, pavimento e soffitto (lastre sottili: si vede solo la faccia interna)
  aggiungi(scatola(cx, (y0 + y1) / 2, z0 - 0.02, w, y1 - y0, 0.04, [12, 24, 1]), legno, 0.55);
  aggiungi(scatola(x0 - 0.02, (y0 + y1) / 2, 0, 0.04, y1 - y0, z1 - z0, [1, 24, 8]), legno, 0.5);
  aggiungi(scatola(x1 + 0.02, (y0 + y1) / 2, 0, 0.04, y1 - y0, z1 - z0, [1, 24, 8]), legno, 0.5);
  aggiungi(scatola(cx, y0 - 0.02, 0, w, 0.04, z1 - z0, [12, 1, 8]), "#6b5138", 1.1);
  aggiungi(scatola(cx, y1 + 0.02, 0, w, 0.04, z1 - z0, [12, 1, 8]), "#8d6b45", 0.8);

  const caso = dado(92);
  for (const r of RIPIANI) {
    aggiungi(scatola(cx, r, -0.66, w, 0.035, 0.5, [10, 1, 3]), "#8d6236", 0.9);
    // la striscia di luce sta sotto il bordo del ripiano sopra
    let x = x0 + 0.08;
    while (x < x1 - 0.3) {
      const largo = 0.24 + caso() * 0.09;
      const quanti = 2 + Math.floor(caso() * 4);
      let y = r + 0.018;
      for (let k = 0; k < quanti; k++) {
        const alto = 0.055 + caso() * 0.03;
        const { g, forze } = piegato(
          scatola(
            x + largo / 2 + (caso() - 0.5) * 0.02,
            y + alto / 2,
            -0.64 + (caso() - 0.5) * 0.02,
            largo - caso() * 0.025,
            alto - 0.004,
            0.34,
            [2, 4, 1],
          ),
        );
        aggiungi(g, STOFFE[Math.floor(caso() * STOFFE.length)], 1.55, false, forze);
        y += alto;
      }
      x += largo + 0.035;
    }
  }
  for (const r of [...RIPIANI.slice(1), 2.46])
    aggiungi(scatola(cx, r - 0.03, -0.42, w - 0.06, 0.018, 0.018), "#ffe2ac", 1, true);

  const unica = mergeGeometries(parti)!;
  parti.forEach((g) => g.dispose());
  return unica;
}

/** Macchia di luce sfumata, disegnata su un canvas. */
export function macchia(stop: [number, string][], forma: "tonda" | "fascio" = "tonda") {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  const grad =
    forma === "tonda"
      ? g.createRadialGradient(128, 128, 0, 128, 128, 128)
      : g.createLinearGradient(0, 0, 0, 256);
  for (const [dove, tinta] of stop) grad.addColorStop(dove, tinta);
  g.fillStyle = grad;
  if (forma === "fascio") {
    // trapezio sfumato: la luce che esce dalla portiera si allarga sull'asfalto
    g.filter = "blur(10px)";
    g.beginPath();
    g.moveTo(84, 8);
    g.lineTo(172, 8);
    g.lineTo(238, 250);
    g.lineTo(18, 250);
    g.closePath();
    g.fill();
  } else g.fillRect(0, 0, 256, 256);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

const CX = (PORTIERA.x0 + PORTIERA.x1) / 2;
const CY = (PORTIERA.y0 + PORTIERA.y1) / 2;
const LARGO = PORTIERA.x1 - PORTIERA.x0;
const ALTO = PORTIERA.y1 - PORTIERA.y0;

/** L'interno del furgone e la luce che ne esce. Va dentro il modello (stesse coordinate). `luce`: da 0 (spento) a 1. */
export function InternoFurgone({ luce }: { luce: React.RefObject<number> }) {
  const stanza = useMemo(() => geometriaInterno(), []);
  const muro = useMemo(() => new MeshBasicMaterial({ vertexColors: true, toneMapped: false }), []);
  const alone = useMemo(
    () =>
      macchia([
        [0, "rgba(255,190,100,.55)"],
        [0.45, "rgba(255,170,80,.18)"],
        [1, "rgba(255,160,70,0)"],
      ]),
    [],
  );
  const fascio = useMemo(
    () =>
      macchia(
        [
          [0, "rgba(255,196,112,.85)"],
          [0.5, "rgba(255,180,90,.28)"],
          [1, "rgba(255,170,80,0)"],
        ],
        "fascio",
      ),
    [],
  );
  const lampada = useRef<PointLight>(null);
  const terra = useRef<Mesh>(null);
  const bagliore = useRef<Mesh>(null);
  const cornice = useRef<Group>(null);
  useFrame(() => {
    const l = luce.current;
    // a portiera chiusa l'interno non si vede: non si disegna nemmeno
    if (cornice.current) cornice.current.visible = l > 0.001;
    muro.color.setScalar(0.03 + l * 1.05);
    if (lampada.current) lampada.current.intensity = l * 9;
    for (const [m, forza] of [
      [terra.current, 0.75],
      [bagliore.current, 0.5],
    ] as const) {
      if (!m) continue;
      m.visible = l > 0.01;
      (m.material as MeshBasicMaterial).opacity = l * forza;
    }
  });
  const bordo = 0.05;
  return (
    <group>
      {/* cornice della portiera: copre lo spessore tra lamiera e interno */}
      <group ref={cornice} visible={false}>
        <mesh geometry={stanza} material={muro} />
        {(
          [
            [CX, PORTIERA.y1 - bordo / 2, LARGO, bordo],
            [CX, PORTIERA.y0 + bordo * 1.4, LARGO, bordo * 2.8],
            [PORTIERA.x0 + bordo / 2, CY, bordo, ALTO],
            [PORTIERA.x1 - bordo / 2, CY, bordo, ALTO],
          ] as const
        ).map(([x, y, w, h]) => (
          <mesh key={`${x}${y}`} position={[x, y, 0.8]}>
            <boxGeometry args={[w, h, 0.26]} />
            <meshStandardMaterial color="#15120e" roughness={0.7} metalness={0.2} />
          </mesh>
        ))}
      </group>
      <pointLight
        ref={lampada}
        position={[CX, 1.7, 1.5]}
        color="#ffb765"
        intensity={0}
        distance={7}
        decay={1.7}
      />
      <mesh ref={bagliore} position={[CX, CY + 0.1, 1.12]} renderOrder={1}>
        <planeGeometry args={[LARGO * 2.3, ALTO * 1.8]} />
        <meshBasicMaterial
          map={alone}
          transparent
          depthWrite={false}
          blending={AdditiveBlending}
          toneMapped={false}
        />
      </mesh>
      <mesh ref={terra} rotation={[-Math.PI / 2, 0, 0]} position={[CX, 0.02, 2.55]} renderOrder={1}>
        <planeGeometry args={[LARGO * 2.1, 3.3]} />
        <meshBasicMaterial
          map={fascio}
          transparent
          depthWrite={false}
          blending={AdditiveBlending}
          side={DoubleSide}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}
