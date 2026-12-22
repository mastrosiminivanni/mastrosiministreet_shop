"use client";

import { useFrame } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import { useMemo, useRef } from "react";
import {
  Group,
  LinearMipmapLinearFilter,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  ShaderMaterial,
  SRGBColorSpace,
  Vector2,
  type Texture,
} from "three";
import type { PosaCapo } from "./regia";

const FORMA = new PlaneGeometry(1, 1, 36, 40);

/**
 * Dal ritaglio piatto a un capo con il suo volume: il contorno sfocato della foto diventa lo spessore (gonfio al centro,
 * sottile sui bordi). Il vento piega la parte bassa, la luce segue le curve.
 */
const VERTICI = /* glsl */ `
  uniform sampler2D mappa;
  uniform vec2 misura;
  uniform float spessore, vento, tempo, specchio;
  varying vec2 vUv;
  varying float vLuce;
  float gonfio(vec2 p) {
    // il ritaglio arriva fino al bordo dell'immagine: anche lì lo spessore deve tornare a zero
    vec2 b = min(p, 1.0 - p);
    return smoothstep(0.6, 1.0, textureLod(mappa, p, 4.6).a) * smoothstep(0.0, 0.09, min(b.x, b.y));
  }
  void main() {
    vUv = vec2(mix(uv.x, 1.0 - uv.x, specchio), uv.y);
    float e = 0.045;
    vec2 pend = vec2(
      gonfio(vUv + vec2(e, 0.0)) - gonfio(vUv - vec2(e, 0.0)),
      gonfio(vUv + vec2(0.0, e)) - gonfio(vUv - vec2(0.0, e)));
    pend.x *= mix(1.0, -1.0, specchio);
    vec3 n = normalize(vec3(-pend * spessore / (2.0 * e), 1.0));
    n = normalize(mat3(modelMatrix) * n);
    vLuce = 0.8 + 0.34 * dot(n, normalize(vec3(0.35, 0.55, 0.85)));
    vec3 p = vec3(position.xy * misura, spessore * gonfio(vUv));
    float giu = 0.5 - position.y;
    giu *= giu;
    float lato = mix(1.0, -1.0, specchio);
    p.x += lato * vento * giu * 0.5;
    p.z += sin(tempo * 1.6 + position.x * 4.0 + position.y * 2.5) * giu * 0.018;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;
const COLORE = /* glsl */ `
  uniform sampler2D mappa;
  uniform float fuori, luceDentro, ombra, presente;
  varying vec2 vUv;
  varying float vLuce;
  void main() {
    vec4 c = texture2D(mappa, vUv);
    if (c.a < 0.02) discard;
    vec3 nelFurgone = c.rgb * vec3(1.0, 0.72, 0.42) * 0.55 * luceDentro;
    vec3 allAperto = c.rgb * vLuce * ombra;
    gl_FragColor = vec4(mix(nelFurgone, allAperto, fuori), c.a * presente);
    #include <colorspace_fragment>
  }
`;

export type RitaglioScena = {
  src: string;
  w: number;
  h: number;
  retro?: { src: string; w: number; h: number };
};

/** Tutti i capi occupano più o meno lo stesso spazio: i pantaloni sono più alti, i giubbotti più larghi. */
export function misuraCapo(w: number, h: number) {
  const forma = w / h;
  const alto = Math.min(1.62, Math.sqrt(1.5 / forma));
  return { w: alto * forma, h: alto };
}

function prepara(t: Texture) {
  t.colorSpace = SRGBColorSpace;
  t.minFilter = LinearMipmapLinearFilter;
  t.anisotropy = 4;
  t.needsUpdate = true;
}

function materiale(mappa: Texture, m: { w: number; h: number }, specchio: boolean, ombra: number) {
  return new ShaderMaterial({
    vertexShader: VERTICI,
    fragmentShader: COLORE,
    transparent: true,
    depthWrite: false,
    uniforms: {
      mappa: { value: mappa },
      misura: { value: new Vector2(m.w, m.h) },
      spessore: { value: 0.13 },
      vento: { value: 0 },
      tempo: { value: 0 },
      specchio: { value: specchio ? 1 : 0 },
      ombra: { value: ombra },
      fuori: { value: 0 },
      presente: { value: 0 },
      luceDentro: { value: 0 },
    },
  });
}

/** Un capo vero, scontornato, che esce dal furgone girando su se stesso: dietro mostra il retro, se la foto ce l'ha. */
export function CapoInVolo({
  capo,
  indice,
  posa,
  luce,
  sopra,
  ombraTerra,
  dopo,
}: {
  capo: RitaglioScena;
  indice: number;
  posa: () => PosaCapo;
  luce: React.RefObject<number>;
  sopra: React.RefObject<number>;
  ombraTerra: Texture;
  /** dopo aver messo il capo al suo posto: la pagina ci aggancia nome e prezzo */
  dopo: (gruppo: Group, posa: PosaCapo, misura: { w: number; h: number }) => void;
}) {
  const foto = useTexture(capo.retro ? [capo.src, capo.retro.src] : [capo.src]);
  const misura = useMemo(() => misuraCapo(capo.w, capo.h), [capo]);
  const [davanti, dietro] = useMemo(() => {
    foto.forEach(prepara);
    const retro = capo.retro && foto[1];
    return [
      materiale(foto[0], misura, false, 1),
      retro
        ? // stessa misura del davanti: di taglio i due contorni combaciano
          materiale(retro, misura, false, 1)
        : // senza foto del retro si vede la stessa sagoma, in ombra
          materiale(foto[0], misura, true, 0.32),
    ];
  }, [foto, misura, capo]);
  const gruppo = useRef<Group>(null);
  const terra = useRef<Mesh>(null);
  const a = useRef<Mesh>(null);
  const b = useRef<Mesh>(null);
  const prima = useRef<{ x: number; vento: number } | null>(null);
  const curioso = useRef(0);

  useFrame(({ clock }, dt) => {
    const g = gruppo.current;
    if (!g) return;
    const p = posa();
    const t = clock.elapsedTime;
    const fermo = p.fuori; // dentro il furgone non galleggia
    g.position.set(p.x, p.y + Math.sin(t * 1.1 + indice * 1.7) * 0.022 * fermo, p.z);
    // con il mouse sopra: chi ha la foto del retro si volta, gli altri si inclinano appena
    const voltato = sopra.current === indice ? (capo.retro ? Math.PI : 0.4) : 0;
    curioso.current = MathUtils.damp(curioso.current, voltato, 5, Math.min(dt, 0.05));
    g.rotation.y = p.giro + curioso.current + Math.sin(t * 0.8 + indice * 2.1) * 0.05 * fermo;
    // il vento: chi si sposta in fretta lascia indietro l'orlo
    const v = prima.current ? (p.x - prima.current.x) / Math.max(dt, 1 / 120) : 0;
    const vento = MathUtils.damp(
      prima.current?.vento ?? 0,
      MathUtils.clamp(-v * 0.16, -0.5, 0.5),
      6,
      dt,
    );
    prima.current = { x: p.x, vento };
    const mostraDavanti = Math.cos(g.rotation.y) >= 0;
    // i capi sono trasparenti sui bordi: si disegnano dal più lontano al più vicino, prima la faccia dietro
    const ordine = 10 + Math.round((p.z + 2) * 40) * 2;
    if (a.current) a.current.renderOrder = ordine + (mostraDavanti ? 1 : 0);
    if (b.current) b.current.renderOrder = ordine + (mostraDavanti ? 0 : 1);
    for (const m of [davanti, dietro]) {
      m.uniforms.tempo.value = t;
      m.uniforms.vento.value = vento;
      m.uniforms.fuori.value = p.fuori;
      m.uniforms.presente.value = p.presente;
      m.uniforms.luceDentro.value = luce.current;
    }
    g.visible = p.presente > 0.01;
    if (terra.current) {
      terra.current.position.set(p.x, 0.016, p.z);
      terra.current.visible = g.visible && p.fuori > 0.02;
      (terra.current.material as MeshBasicMaterial).opacity = p.fuori * 0.55;
    }
    dopo(g, p, misura);
  });

  return (
    <>
      <group ref={gruppo} visible={false}>
        <mesh ref={a} geometry={FORMA} material={davanti} frustumCulled={false} />
        <mesh
          ref={b}
          geometry={FORMA}
          material={dietro}
          rotation-y={Math.PI}
          frustumCulled={false}
        />
      </group>
      <mesh ref={terra} rotation-x={-Math.PI / 2} renderOrder={2} visible={false}>
        <planeGeometry args={[misura.w * 1.25, 0.7]} />
        <meshBasicMaterial map={ombraTerra} transparent depthWrite={false} toneMapped={false} />
      </mesh>
    </>
  );
}
