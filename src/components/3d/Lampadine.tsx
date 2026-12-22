"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  Group,
  InstancedMesh,
  Object3D,
  Points,
  TubeGeometry,
  Vector3,
} from "three";
import { macchia } from "./InternoFurgone";

type Filo = {
  da: [number, number, number];
  a: [number, number, number];
  pancia: number;
  quante: number;
};

/** Fili di lampadine come alle feste di paese: partono dal tetto del furgone e si accendono una dopo l'altra. */
export function Lampadine({
  fili,
  calate,
  accese,
}: {
  fili: Filo[];
  /** 0 = ancora fuori dall'inquadratura, 1 = al loro posto */
  calate: React.RefObject<number>;
  accese: React.RefObject<number>;
}) {
  const { cavi, punti } = useMemo(() => {
    const cavi: TubeGeometry[] = [];
    const punti: { pos: Vector3; quando: number }[] = [];
    for (const f of fili) {
      const da = new Vector3(...f.da);
      const a = new Vector3(...f.a);
      const tappe = Array.from({ length: 13 }, (_, i) => {
        const t = i / 12;
        const p = da.clone().lerp(a, t);
        p.y -= f.pancia * 4 * t * (1 - t);
        return p;
      });
      const curva = new CatmullRomCurve3(tappe);
      cavi.push(new TubeGeometry(curva, 36, 0.009, 4));
      for (let i = 0; i < f.quante; i++) {
        const t = (i + 0.6) / f.quante;
        const p = curva.getPointAt(t);
        p.y -= 0.075;
        punti.push({ pos: p, quando: t * 0.8 });
      }
    }
    return { cavi, punti };
  }, [fili]);

  const alone = useMemo(
    () =>
      macchia([
        [0, "rgba(255,214,150,1)"],
        [0.12, "rgba(255,190,110,.55)"],
        [0.4, "rgba(255,170,80,.12)"],
        [1, "rgba(255,160,70,0)"],
      ]),
    [],
  );
  const aloni = useMemo(() => {
    const g = new BufferGeometry();
    g.setAttribute(
      "position",
      new BufferAttribute(new Float32Array(punti.flatMap((p) => p.pos.toArray())), 3),
    );
    g.setAttribute("color", new BufferAttribute(new Float32Array(punti.length * 3), 3));
    return g;
  }, [punti]);

  const bulbi = useRef<InstancedMesh>(null);
  const luci = useRef<Points>(null);
  const ultimo = useRef(-1);
  const tutto = useRef<Group>(null);
  useFrame(() => {
    if (tutto.current) {
      tutto.current.visible = calate.current > 0.01;
      tutto.current.position.y = (1 - calate.current) * 3.2;
    }
    const m = bulbi.current;
    if (!m) return;
    if (ultimo.current < 0) {
      const o = new Object3D();
      punti.forEach((p, i) => {
        o.position.copy(p.pos);
        o.updateMatrix();
        m.setMatrixAt(i, o.matrix);
      });
      m.instanceMatrix.needsUpdate = true;
    }
    const v = accese.current;
    if (v === ultimo.current) return;
    ultimo.current = v;
    const c = new Color();
    const col = aloni.getAttribute("color") as BufferAttribute;
    punti.forEach((p, i) => {
      // ognuna si accende con un piccolo colpo di luce, poi si calma
      const k = Math.min(1, Math.max(0, (v - p.quando) / 0.2));
      const forza = k === 0 ? 0 : k < 0.5 ? k * 2.6 : 1.3 - (k - 0.5) * 0.6;
      c.setRGB(0.09 + forza * 1.5, 0.075 + forza * 1.05, 0.06 + forza * 0.5);
      m.setColorAt(i, c);
      col.setXYZ(i, forza * 0.75, forza * 0.75, forza * 0.75);
    });
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    col.needsUpdate = true;
  });

  return (
    <group ref={tutto} visible={false}>
      {cavi.map((g, i) => (
        <mesh key={i} geometry={g}>
          <meshBasicMaterial color="#3a332a" toneMapped={false} />
        </mesh>
      ))}
      <instancedMesh ref={bulbi} args={[undefined, undefined, punti.length]} frustumCulled={false}>
        <sphereGeometry args={[0.042, 10, 8]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
      <points ref={luci} geometry={aloni} renderOrder={3} frustumCulled={false}>
        <pointsMaterial
          map={alone}
          size={0.85}
          vertexColors
          transparent
          depthWrite={false}
          blending={AdditiveBlending}
          toneMapped={false}
        />
      </points>
    </group>
  );
}
