"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import { Suspense, useEffect, useMemo, useRef, useSyncExternalStore } from "react";
import {
  CanvasTexture,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  RepeatWrapping,
  Vector3,
  type Group,
  type Object3D,
} from "three";
import { asset } from "@/lib/asset";
import { iscriviTema, leggiTema, type Tema } from "@/lib/theme";
import { CapoInVolo, type RitaglioScena } from "./CapoInVolo";
import { InternoFurgone, macchia } from "./InternoFurgone";
import { Lampadine } from "./Lampadine";
import { apriPortiera, staccaPortiera } from "./portiera";
import { regiaCamera, regiaCapo, regiaFurgone, type PosaCapo, type Schermo } from "./regia";
import { SceneCanvas } from "./SceneBase";
import { SceneBoundary } from "./SceneBoundary";
import { applicaTemaFurgone } from "./temaFurgone";
import { annunciaFurgonePronto, MODEL_CENTER_X, MODEL_SCALE, WHEEL_R } from "./Van";

/** Quello che la pagina passa alla scena. I `ref` si leggono a ogni disegno, senza far ridisegnare React. */
export type Spettacolo = {
  capi: RitaglioScena[];
  /** quanto si è scorso nella prima schermata, da 0 a 1 */
  scorso: React.RefObject<number>;
  /** lo spazio del furgone parcheggiato: di quanti pixel sta sotto il centro della scena e quanto è alto */
  posto: React.RefObject<{ sposta: number; alto: number }>;
  /** il capo sotto il puntatore del mouse (-1: nessuno): si gira e mostra il retro */
  sopra: React.RefObject<number>;
  /** i link con nome e prezzo, uno per capo: la scena li tiene agganciati al capo */
  cartellini: React.RefObject<(HTMLElement | null)[]>;
};

/** L'asfalto della piazza: sfuma nel fondo della pagina, quindi non si vede dove finisce. */
function Piazza({ svolta }: { svolta: React.RefObject<number> }) {
  const strisce = useRef<Group>(null);
  // davanti al banco le strisce si spengono: lì passano i nomi dei capi
  useFrame(() => {
    for (const s of strisce.current?.children ?? [])
      ((s as Mesh).material as MeshBasicMaterial).opacity = 1 - svolta.current * 0.8;
  });
  const chiaro = useSyncExternalStore<Tema>(iscriviTema, leggiTema, () => "dark") === "light";
  const { grana, sfuma } = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const g = c.getContext("2d")!;
    const d = g.createImageData(256, 256);
    let s = 7;
    for (let i = 0; i < d.data.length; i += 4) {
      s = (s * 16807) % 2147483647;
      const v = 205 + (s % 51);
      d.data.set([v, v, v, 255], i);
    }
    g.putImageData(d, 0, 0);
    const grana = new CanvasTexture(c);
    grana.wrapS = grana.wrapT = RepeatWrapping;
    grana.repeat.set(16, 8);
    const f = document.createElement("canvas");
    f.width = 64;
    f.height = 256;
    const h = f.getContext("2d")!;
    const v = h.createLinearGradient(0, 0, 0, 256);
    v.addColorStop(0, "#000");
    v.addColorStop(0.3, "#fff");
    v.addColorStop(0.62, "#fff");
    v.addColorStop(1, "#000");
    h.fillStyle = v;
    h.fillRect(0, 0, 64, 256);
    return { grana, sfuma: new CanvasTexture(f) };
  }, []);
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, 1]} renderOrder={-2}>
        <planeGeometry args={[60, 17]} />
        <meshStandardMaterial
          color={chiaro ? "#b3afa4" : "#1d1b18"}
          map={grana}
          alphaMap={sfuma}
          transparent
          depthWrite={false}
          roughness={1}
          envMapIntensity={0.05}
        />
      </mesh>
      <group ref={strisce}>
        {Array.from({ length: 21 }, (_, i) => (
          <mesh
            key={i}
            rotation-x={-Math.PI / 2}
            position={[(i - 10) * 2.4, 0.006, 1.95]}
            renderOrder={-1}
          >
            <planeGeometry args={[1.2, 0.09]} />
            <meshBasicMaterial
              color={chiaro ? "#8a6414" : "#d4a85c"}
              transparent
              depthWrite={false}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/** Testo di fianco al furgone (computer) o sopra (telefono). La stessa regola è nel CSS: variante "largo" in globals.css. */
const èLargo = (s: { width: number }) =>
  s.width >= 1024 && window.matchMedia("(min-aspect-ratio: 11/10)").matches;

const _pos = new Vector3();
const _a = new Vector3();
const _b = new Vector3();

/** Copia del modello con la portiera staccata, le ruote da far girare e i fanali posteriori da accendere. */
function preparaFurgone(scene: Object3D) {
  const modello = scene.clone(true);
  const portiera = staccaPortiera(modello);
  const ruote: Object3D[] = [];
  const stop: MeshStandardMaterial[] = [];
  modello.traverse((o) => {
    if (o.name.startsWith("Ruota_")) ruote.push(o);
    const mesh = o as Mesh;
    const m = mesh.material as MeshStandardMaterial | undefined;
    if (m?.name !== "Stop") return;
    // copia: gli stessi materiali li usa anche il furgone del giro settimanale
    const suo = m.clone();
    mesh.material = suo;
    stop.push(suo);
  });
  return { modello, portiera, ruote, stop };
}

function gira(ruote: Object3D[], strada: number) {
  for (const r of ruote) r.rotation.z -= strada / (WHEEL_R * MODEL_SCALE);
}
function accendi(fanali: MeshStandardMaterial[], forza: number) {
  for (const f of fanali) f.emissiveIntensity = forza;
}

/** Il furgone vero con la portiera che scorre. Quando arriva fa il doppio lampeggio, come quando lo apri col telecomando. */
function Furgone({
  gruppo,
  aperta,
  luce,
}: {
  gruppo: React.RefObject<Group | null>;
  aperta: React.RefObject<number>;
  luce: React.RefObject<number>;
}) {
  const { scene } = useGLTF(asset("/models/van.glb"));
  const ombra = useMemo(
    () =>
      macchia([
        [0, "rgba(0,0,0,.85)"],
        [0.55, "rgba(0,0,0,.55)"],
        [1, "rgba(0,0,0,0)"],
      ]),
    [],
  );
  const { modello, portiera, ruote, stop } = useMemo(() => preparaFurgone(scene), [scene]);

  const tema = useSyncExternalStore<Tema>(iscriviTema, leggiTema, () => "dark");
  useEffect(() => {
    void applicaTemaFurgone(modello, tema);
  }, [modello, tema]);
  useEffect(() => {
    annunciaFurgonePronto();
  }, []);

  const nato = useRef<number | null>(null);
  const xPrima = useRef<number | null>(null);
  useFrame(({ clock }) => {
    apriPortiera(portiera, aperta.current);
    const x = gruppo.current?.getWorldPosition(_pos).x ?? 0;
    if (xPrima.current !== null) gira(ruote, x - xPrima.current);
    xPrima.current = x;
    nato.current ??= clock.elapsedTime;
    const t = clock.elapsedTime - nato.current - 0.5;
    const lampo = (t > 0 && t < 0.18) || (t > 0.36 && t < 0.54);
    accendi(stop, lampo ? 4 : 0.2);
  });

  return (
    <group ref={gruppo}>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.012, 0]} renderOrder={0}>
        <planeGeometry args={[8.4, 3.9]} />
        <meshBasicMaterial map={ombra} transparent depthWrite={false} toneMapped={false} />
      </mesh>
      <group scale={MODEL_SCALE}>
        <group position={[-MODEL_CENTER_X, 0.01, 0]}>
          <primitive object={modello} />
          <InternoFurgone luce={luce} />
        </group>
      </group>
    </group>
  );
}

const FILI_LARGO = [
  { da: [-3.2, 2.98, 0.9], a: [-7.4, 4.5, 4.2], pancia: 0.75, quante: 11 },
  { da: [-1.2, 3.02, 1.05], a: [-4.6, 4.75, 6], pancia: 0.6, quante: 10 },
  { da: [1.7, 3.02, 1.05], a: [4.9, 4.75, 6], pancia: 0.6, quante: 10 },
  { da: [2.6, 2.9, 0.9], a: [7.6, 4.5, 4.2], pancia: 0.75, quante: 11 },
] satisfies React.ComponentProps<typeof Lampadine>["fili"];
const FILI_STRETTO = [
  { da: [-2.4, 2.86, 2], a: [2.4, 2.86, 2], pancia: 0.3, quante: 15 },
] satisfies React.ComponentProps<typeof Lampadine>["fili"];

function Scena({ capi, scorso, posto, sopra, cartellini }: Spettacolo) {
  const largo = useThree((s) => èLargo(s.size));
  const furgone = useRef<Group>(null);
  const p = useRef(0);
  const aperta = useRef(0);
  const luce = useRef(0);
  const lampadine = useRef(0);
  const calate = useRef(0);
  const svolta = useRef(0);
  const puntatore = useRef({ x: 0, morbido: 0 });
  const ombraTerra = useMemo(
    () =>
      macchia([
        [0, "rgba(0,0,0,.9)"],
        [1, "rgba(0,0,0,0)"],
      ]),
    [],
  );
  useEffect(() => {
    const muovi = (e: PointerEvent) => {
      if (e.pointerType === "mouse") puntatore.current.x = (e.clientX / window.innerWidth) * 2 - 1;
    };
    window.addEventListener("pointermove", muovi, { passive: true });
    return () => window.removeEventListener("pointermove", muovi);
  }, []);

  const schermo = useRef<Schermo>({ largo, forma: 1, alto: 700, spazio: 0.4 });
  // -1: prima di tutti gli altri, così capi e link usano la camera di questo disegno e non del precedente
  useFrame(({ camera, size, gl }, dt) => {
    schermo.current = {
      largo: èLargo(size),
      forma: size.width / size.height,
      alto: size.height,
      spazio: posto.current.alto / size.height,
    };
    p.current = MathUtils.damp(p.current, scorso.current, 9, Math.min(dt, 0.05));
    if (Math.abs(p.current - scorso.current) < 0.0004) p.current = scorso.current;
    const f = regiaFurgone(p.current, schermo.current);
    aperta.current = f.portiera;
    luce.current = f.luce;
    lampadine.current = f.lampadine;
    calate.current = f.fili;
    svolta.current = f.svolta;
    // si fa sera: furgone e asfalto si abbassano, capi e luci no (non passano dall'esposizione). Nel tema chiaro resta giorno
    const sera = leggiTema() === "light" ? 0.15 : 0.5;
    gl.toneMappingExposure = 1 - f.svolta * sera;
    const mouse = puntatore.current;
    mouse.morbido = MathUtils.damp(mouse.morbido, mouse.x, 4, dt);
    if (furgone.current) {
      furgone.current.position.x = f.x;
      furgone.current.rotation.y = f.giro + mouse.morbido * 0.1 * (1 - f.svolta);
    }
    const c = regiaCamera(p.current, schermo.current);
    const cam = camera as PerspectiveCamera;
    cam.position.set(mouse.morbido * 0.45 * f.svolta, c.y, c.z);
    cam.lookAt(0, c.guardaY, 0);
    const giu = c.parcheggio * posto.current.sposta + c.sposta;
    cam.setViewOffset(size.width, size.height, 0, -giu, size.width, size.height);
    cam.updateMatrixWorld();
  }, -1);

  const size = useThree((s) => s.size);
  const camera = useThree((s) => s.camera);
  const aggancia = (i: number) => (g: Group, posa: PosaCapo, misura: { w: number; h: number }) => {
    const el = cartellini.current[i];
    if (!el) return;
    if (posa.etichetta < 0.01) {
      el.style.visibility = "hidden";
      return;
    }
    // il rettangolo del capo sullo schermo: il link gli sta esattamente sopra, il nome sotto
    _a.set(g.position.x - misura.w / 2, g.position.y + misura.h / 2, g.position.z).project(camera);
    _b.set(g.position.x + misura.w / 2, g.position.y - misura.h / 2, g.position.z).project(camera);
    const x = ((_a.x + 1) / 2) * size.width;
    const y = ((1 - _a.y) / 2) * size.height;
    const w = ((_b.x - _a.x) / 2) * size.width;
    const h = ((_a.y - _b.y) / 2) * size.height;
    el.style.visibility = "visible";
    el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    el.style.width = `${w.toFixed(1)}px`;
    el.style.setProperty("--alto", `${h.toFixed(1)}px`);
    el.style.setProperty("--vista", posa.etichetta.toFixed(3));
  };

  return (
    <>
      <Piazza svolta={svolta} />
      <Furgone gruppo={furgone} aperta={aperta} luce={luce} />
      <Lampadine
        key={largo ? "largo" : "stretto"}
        fili={largo ? FILI_LARGO : FILI_STRETTO}
        calate={calate}
        accese={lampadine}
      />
      {capi.map((capo, i) => (
        // se una foto non arriva manca solo quel capo, il resto della scena va avanti
        <SceneBoundary key={capo.src} fallback={null}>
          <Suspense fallback={null}>
            <CapoInVolo
              capo={capo}
              indice={i}
              posa={() => regiaCapo(p.current, i, capi.length, schermo.current)}
              luce={luce}
              sopra={sopra}
              ombraTerra={ombraTerra}
              dopo={aggancia(i)}
            />
          </Suspense>
        </SceneBoundary>
      ))}
    </>
  );
}

export default function HeroScene({ congela, ...props }: Spettacolo & { congela: boolean }) {
  return (
    <SceneCanvas adatta={false} congela={congela}>
      <Scena {...props} />
    </SceneCanvas>
  );
}
