import {
  Group,
  Mesh,
  MeshStandardMaterial,
  type Object3D,
  type WebGLProgramParametersWithUniforms,
} from "three";

/**
 * La portiera scorrevole del furgone. Nel modello la carrozzeria è un pezzo unico: qui si ritaglia lungo le fessure vere
 * della portiera (misure in metri, coordinate del modello) senza toccare il file. La stessa carrozzeria si disegna due volte:
 * una senza la portiera, una con la portiera sola, che così può scorrere.
 */
export const PORTIERA = { x0: -0.955, x1: 0.643, y0: 0.27, y1: 2.32, z: 0.55 } as const;

const dentro = `vLocale.z > ${PORTIERA.z} && vLocale.x > ${PORTIERA.x0} && vLocale.x < ${PORTIERA.x1} && vLocale.y > ${PORTIERA.y0} && vLocale.y < ${PORTIERA.y1}`;

function tagliato(originale: MeshStandardMaterial, soloPortiera: boolean) {
  // il "gemello" del tema chiaro resta all'originale: questa copia si farà il suo, con lo stesso taglio
  const dati = originale.userData;
  originale.userData = {};
  const m = originale.clone();
  originale.userData = dati;
  m.onBeforeCompile = (s: WebGLProgramParametersWithUniforms) => {
    s.vertexShader = `varying vec3 vLocale;\n${s.vertexShader.replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\nvLocale = position;",
    )}`;
    s.fragmentShader = `varying vec3 vLocale;\n${s.fragmentShader.replace(
      "#include <clipping_planes_fragment>",
      `bool dentro = ${dentro};\nif (${soloPortiera ? "!dentro" : "dentro"}) discard;`,
    )}`;
  };
  m.customProgramCacheKey = () => (soloPortiera ? "portiera" : "senza-portiera");
  return m;
}

/** Stacca la portiera da una copia del modello. Restituisce il gruppo da muovere (figlio del modello, fermo a zero). */
export function staccaPortiera(modello: Object3D): Group {
  const portiera = new Group();
  portiera.name = "Portiera";
  const pezzi: Mesh[] = [];
  for (const nome of ["Carrozzeria", "Dettagli"])
    modello.getObjectByName(nome)?.traverse((o) => {
      if ((o as Mesh).isMesh) pezzi.push(o as Mesh);
    });
  for (const pezzo of pezzi) {
    const materiale = pezzo.material as MeshStandardMaterial;
    pezzo.geometry.computeBoundingBox();
    const b = pezzo.geometry.boundingBox!;
    const tocca =
      b.max.z > PORTIERA.z &&
      b.max.x > PORTIERA.x0 &&
      b.min.x < PORTIERA.x1 &&
      b.max.y > PORTIERA.y0;
    if (!tocca) continue;
    const anta = new Mesh(pezzo.geometry, tagliato(materiale, true));
    anta.castShadow = pezzo.castShadow;
    portiera.add(anta);
    pezzo.material = tagliato(materiale, false);
  }
  modello.add(portiera);
  return portiera;
}

/** La portiera vera prima esce di qualche centimetro, poi scorre verso il retro. `quanto` va da 0 (chiusa) a 1 (aperta). */
export function apriPortiera(portiera: Group, quanto: number) {
  const esce = Math.min(1, quanto / 0.16);
  const scorre = Math.max(0, (quanto - 0.12) / 0.88);
  portiera.position.z = 0.1 * esce * (2 - esce);
  portiera.position.x = -1.52 * (1 - (1 - scorre) ** 3);
}
