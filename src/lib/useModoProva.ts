import { useSyncExternalStore } from "react";

// "?prova" nell'indirizzo forza la modalità prova (serve ai test e per provare senza toccare l'archivio vero).
const subscribeNiente = () => () => {};
const leggiProva = () => new URLSearchParams(window.location.search).has("prova");
export const useModoProva = () => useSyncExternalStore(subscribeNiente, leggiProva, () => false);
