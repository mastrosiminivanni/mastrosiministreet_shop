"use client";

import { useEffect, useRef } from "react";
import { cuci, ricamo, stendi } from "@/lib/tessera/ricamo";
import { TOPPE } from "@/lib/tessera/toppe";
import { chiaveToppa, nomeSullaToppa } from "@/lib/tessera/regole";

/** Il ricamo di un paese con il font del sito. Aspetta che il font ci sia, altrimenti il nome verrebbe ricamato con un altro. */
export async function preparaRicamo(paese: string) {
  const famiglia = getComputedStyle(document.body).fontFamily;
  await document.fonts.load(`800 20px ${famiglia}`, "A").catch(() => {});
  return ricamo(chiaveToppa(paese), nomeSullaToppa(paese), famiglia);
}

export const soggettoToppa = (paese: string) =>
  (TOPPE[chiaveToppa(paese)] ?? TOPPE.furgone).soggetto;

/** Una toppa già cucita. La larghezza la decide chi la usa. */
export function Toppa({ paese, className }: { paese: string; className?: string }) {
  const tela = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let vivo = true;
    void preparaRicamo(paese).then((r) => {
      const c = tela.current;
      if (!vivo || !c) return;
      const px = Math.round(c.clientWidth * Math.min(3, window.devicePixelRatio || 1)) || 400;
      c.width = c.height = px;
      const ctx = c.getContext("2d")!;
      stendi(ctx, r, px);
      cuci(ctx, r, 0, r.punti.length);
    });
    return () => {
      vivo = false;
    };
  }, [paese]);
  return (
    <canvas
      ref={tela}
      role="img"
      aria-label={`Toppa di ${paese}: ${soggettoToppa(paese)}`}
      className={`aspect-square ${className ?? ""}`}
    />
  );
}
