"use client";

import { useCallback, useSyncExternalStore } from "react";
import { supabaseConfigurato } from "@/lib/supabase";
import { storeCliente } from "@/lib/tessera/cliente";
import { storeProva } from "@/lib/tessera/prova";
import { useModoProva } from "@/lib/useModoProva";
import { TesseraCliente } from "./TesseraCliente";
import { Telo } from "./Stoffa";

const ascolta = (cb: () => void) => {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
};

/** Collega la tessera all'indirizzo della pagina. Con "?prova" lavora solo in questo browser. */
export function PaginaTessera() {
  const hash = useSyncExternalStore<string | null>(
    ascolta,
    () => window.location.hash,
    () => null,
  );
  const prova = useModoProva();
  const pulisci = useCallback(() => {
    history.replaceState(history.state, "", window.location.pathname + window.location.search);
  }, []);
  if (hash === null) return <Telo>{null}</Telo>;
  return (
    <TesseraCliente
      store={prova || !supabaseConfigurato ? storeProva : storeCliente}
      hash={hash}
      onHashLetto={pulisci}
    />
  );
}
