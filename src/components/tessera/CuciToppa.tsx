"use client";

import { useEffect, useEffectEvent, useRef } from "react";
import { cuci, LATO, stendi } from "@/lib/tessera/ricamo";
import { preparaRicamo } from "./Toppa";

const DURATA = 3600;

/**
 * La toppa nuova si cuce davanti agli occhi, punto dopo punto, poi vola al suo posto (`arrivo`).
 * Chi ha chiesto meno movimento la trova già cucita.
 */
export function CuciToppa({
  paese,
  arrivo,
  onFinita,
}: {
  paese: string;
  /** il posto vuoto sulla tessera dove la toppa deve finire */
  arrivo: () => HTMLElement | null;
  onFinita: () => void;
}) {
  const fondo = useRef<HTMLDivElement>(null);
  const tela = useRef<HTMLCanvasElement>(null);
  const ago = useRef<SVGGElement>(null);
  const filo = useRef<SVGPathElement>(null);
  const finita = useEffectEvent(onFinita);
  const dove = useEffectEvent(arrivo);

  useEffect(() => {
    let vivo = true;
    let raf = 0;
    const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;

    void preparaRicamo(paese).then((r) => {
      const c = tela.current;
      if (!vivo || !c) return;
      if (calmo) return finita();
      const px = Math.round(c.clientWidth * Math.min(2, window.devicePixelRatio || 1));
      c.width = c.height = px;
      const ctx = c.getContext("2d")!;
      stendi(ctx, r, px);
      navigator.vibrate?.(Array.from({ length: 60 }, (_, i) => (i % 2 ? 42 : 14)));

      const totale = r.punti.length;
      const inizio = performance.now();
      let fatti = 0;
      const passo = (ora: number) => {
        if (!vivo) return;
        const t = Math.min(1, (ora - inizio) / DURATA);
        // parte piano, accelera come una macchina da cucire e rallenta sul bordo
        const quanti = Math.round(totale * (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2));
        cuci(ctx, r, fatti, quanti);
        fatti = Math.max(fatti, quanti);
        const p = r.punti[Math.min(totale - 1, fatti)];
        const su = Math.abs(Math.sin(ora / 22)) * 9;
        ago.current?.setAttribute("transform", `translate(${p.x2} ${p.y2 - su})`);
        filo.current?.setAttribute(
          "d",
          `M${p.x2 + 13} ${p.y2 - 47 - su} C${p.x2 + 40} ${p.y2 - 90} 190 ${p.y2 - 30} 236 -60`,
        );
        if (t < 1) raf = requestAnimationFrame(passo);
        else posa(c);
      };
      raf = requestAnimationFrame(passo);
    });

    function posa(c: HTMLCanvasElement) {
      ago.current?.parentElement?.setAttribute("style", "opacity:0");
      const posto = dove();
      if (!posto) return finita();
      const a = c.getBoundingClientRect();
      const b = posto.getBoundingClientRect();
      // il posto è girato di qualche grado: il centro è giusto, il lato si prende dalla larghezza vera
      const scala = posto.offsetWidth / a.width;
      const dx = b.left + b.width / 2 - (a.left + a.width / 2);
      const dy = b.top + b.height / 2 - (a.top + a.height / 2);
      const giro = posto.dataset.giro ?? "0";
      fondo.current?.animate({ opacity: [1, 0] }, { duration: 500, delay: 350, fill: "both" });
      const volo = c.animate(
        [
          { transform: "none", easing: "cubic-bezier(.3,0,.2,1)" },
          {
            transform: "scale(1.1) rotate(-3deg)",
            offset: 0.35,
            easing: "cubic-bezier(.6,0,.9,.5)",
          },
          { transform: `translate(${dx}px,${dy}px) scale(${scala}) rotate(${giro}deg)` },
        ],
        { duration: 900, delay: 350, fill: "both" },
      );
      volo.onfinish = () => {
        if (!vivo) return;
        navigator.vibrate?.(45);
        finita();
      };
    }

    return () => {
      vivo = false;
      cancelAnimationFrame(raf);
    };
  }, [paese]);

  return (
    <div className="fixed inset-0 z-30 overflow-hidden">
      <div ref={fondo} className="tela absolute inset-0" />
      <div className="absolute inset-0 grid place-items-center">
        <div className="relative w-[min(82%,calc(50*var(--svh,1svh)))]">
          <canvas ref={tela} className="relative z-10 aspect-square w-full" aria-hidden="true" />
          <svg
            viewBox={`0 0 ${LATO} ${LATO}`}
            className="absolute inset-0 z-20 overflow-visible transition-opacity"
            aria-hidden="true"
          >
            <path ref={filo} fill="none" stroke="#d4a85c" strokeWidth="1.3" />
            <g ref={ago} transform="translate(100 -80)">
              {/* ago inclinato, con la punta nell'origine */}
              <g transform="rotate(16)">
                <path
                  d="M0 0 L-1.9 -14 V-49 Q0 -54 1.9 -49 V-14 Z"
                  fill="#d9d9d6"
                  stroke="#77736c"
                  strokeWidth=".5"
                />
                <path d="M-.4 -10 V-44" stroke="#fff" strokeWidth=".7" />
                <ellipse cx="0" cy="-47" rx=".8" ry="2.4" fill="#181613" />
              </g>
            </g>
          </svg>
        </div>
      </div>
      <p role="status" className="sr-only">
        Cucio la toppa di {paese}
      </p>
    </div>
  );
}
