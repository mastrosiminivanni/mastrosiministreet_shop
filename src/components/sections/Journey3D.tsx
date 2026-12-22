"use client";

import dynamic from "next/dynamic";
import clsx from "clsx";
import { motion, useMotionValueEvent, useScroll } from "framer-motion";
import { useRef, useState } from "react";
import { MARKETS } from "@/data/markets";
import { WheelLoader } from "@/components/3d/WheelLoader";
import { useTodayStop } from "@/lib/useTodayStop";
import { ALTEZZA_GIRO, MarketCard, SCHERMO_GIRO, TitoloGiro } from "./MarketCard";

const RouteScene = dynamic(() => import("@/components/3d/RouteScene"), {
  ssr: false,
  loading: () => <WheelLoader label="Carico il giro…" />,
});

/**
 * Il giro a scorrimento: il furgone "si ferma" a ogni mercato e compare il cartello del paese.
 * I giorni in alto dicono a che punto siamo e portano dritti a una fermata. Si carica solo vicino alla sezione.
 */
export default function Journey3D() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const [stop, setStop] = useState(0);
  const oggi = useTodayStop()?.market?.slug;
  useMotionValueEvent(scrollYProgress, "change", (v) =>
    setStop(Math.min(MARKETS.length - 1, Math.max(0, Math.round(v * (MARKETS.length - 1))))),
  );

  const vaiA = (i: number) => {
    const el = ref.current;
    if (!el) return;
    const corsa = el.offsetHeight - window.innerHeight;
    window.scrollTo({
      top: el.getBoundingClientRect().top + window.scrollY + (corsa * i) / (MARKETS.length - 1),
      behavior: "smooth",
    });
  };

  return (
    <section ref={ref} className="relative" style={{ height: ALTEZZA_GIRO }}>
      {/* fasce che non si sovrappongono: titolo, giorni, strada con il furgone, cartello del paese */}
      <div className={SCHERMO_GIRO}>
        <TitoloGiro />
        <ol className="mx-auto mt-3 grid w-full max-w-6xl grid-cols-6 gap-1 px-4 sm:px-6 md:mt-5">
          {MARKETS.map((m, i) => (
            <li key={m.slug}>
              <button
                type="button"
                onClick={() => vaiA(i)}
                aria-label={`${m.dayName}: ${m.town}`}
                aria-current={i === stop ? "step" : undefined}
                className={clsx(
                  "flex min-h-14 w-full flex-col items-start border-t-4 pt-2 text-left text-sm font-semibold transition-colors md:text-base",
                  i <= stop ? "border-lamina" : "border-white/20",
                  i === stop ? "text-bianco" : "text-bianco/65 hover:text-bianco",
                )}
              >
                {m.dayName.slice(0, 3)}
                {m.slug === oggi && (
                  <span className="block text-xs font-medium text-oro">oggi</span>
                )}
              </button>
            </li>
          ))}
        </ol>
        <div className="relative min-h-0 flex-1">
          <RouteScene progress={scrollYProgress} />
        </div>
        <div className="relative z-10 mx-auto w-full max-w-6xl px-4 pb-4 sm:px-6 md:pb-10">
          <motion.div
            key={stop}
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.28, ease: [0.2, 0.8, 0.2, 1] }}
            className="min-h-[11.5rem]"
          >
            <MarketCard i={stop} />
          </motion.div>
        </div>
      </div>
    </section>
  );
}
