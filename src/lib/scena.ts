/**
 * Eseguito prima del disegno della pagina: segna se la prima schermata può essere quella animata (che è più alta).
 * Stesse regole di `detect` in webgl.ts, senza accendere la scheda grafica. Le finestre altissime sono i programmi che fotografano la
 * pagina intera: lì lo scorrimento animato non serve.
 */
export const SCRIPT_SCENA = `(function(){try{var n=navigator;if("WebGL2RenderingContext"in window&&!matchMedia("(prefers-reduced-motion: reduce)").matches&&(n.deviceMemory||8)>2&&(n.hardwareConcurrency||8)>2&&innerHeight<2600)document.documentElement.dataset.scena=""}catch(e){}})()`;
