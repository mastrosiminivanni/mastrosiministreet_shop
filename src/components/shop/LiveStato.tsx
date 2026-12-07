"use client";

import { nonDisponibile, useCapiLive } from "@/lib/capiLive";

/** Mostra `children` finché il capo è in vendita; se nel frattempo è stato venduto (o tolto) mostra `venduto`. */
export function LiveStato({
  id,
  daFile,
  children,
  venduto,
}: {
  id: string;
  /** Capo scritto in src/data/capi-vinted.ts: il pannello non lo conosce, resta com'è. */
  daFile?: boolean;
  children: React.ReactNode;
  venduto: React.ReactNode;
}) {
  const live = useCapiLive();
  return <>{nonDisponibile(live, id, daFile) ? venduto : children}</>;
}
