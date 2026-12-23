import clsx from "clsx";
import { asset } from "@/lib/asset";

/** Doppia impuntura dorata, come sui jeans. */
export function Impuntura({ className }: { className?: string }) {
  return <div aria-hidden="true" className={clsx("impuntura", className)} />;
}

/** L'etichetta tessuta cucita in vita, con il nome del negozio e sotto quello che serve. */
export function Etichetta({ children }: { children?: React.ReactNode }) {
  return (
    <div className="etichetta">
      {/* eslint-disable-next-line @next/next/no-img-element -- sagoma piccola, usata anche fuori da Next nell'anteprima */}
      <img
        src={asset("/tessera/scritta.webp")}
        alt="Mastrosimini Street Shop"
        width={620}
        height={169}
        className="h-7 w-auto"
      />
      {children}
    </div>
  );
}

/** La grana del gesso. Una volta sola per pagina, prima dei <Gesso>. */
export function GranaGesso() {
  return (
    <svg width="0" height="0" className="absolute" aria-hidden="true">
      <filter id="gesso" x="-5%" y="-5%" width="110%" height="110%">
        <feTurbulence
          type="fractalNoise"
          baseFrequency=".35"
          numOctaves="2"
          seed="4"
          result="grana"
        />
        <feDisplacementMap in="SourceGraphic" in2="grana" scale="5" result="mosso" />
        <feColorMatrix
          in="grana"
          values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 -4 0 0 2.9"
          result="buchi"
        />
        <feComposite in="mosso" in2="buchi" operator="in" />
      </filter>
    </svg>
  );
}

/** Il posto di una toppa che manca, segnato con il gesso da sarto. */
export function Gesso({ children }: { children?: React.ReactNode }) {
  return (
    <span className="relative grid aspect-square w-full place-items-center">
      <svg viewBox="0 0 200 200" className="absolute inset-0" aria-hidden="true">
        <circle
          cx="100"
          cy="100"
          r="82"
          fill="none"
          stroke="#f0ebe1"
          strokeWidth="6.5"
          strokeDasharray="20 12.2"
          filter="url(#gesso)"
          opacity=".7"
        />
      </svg>
      {children}
    </span>
  );
}

/** Tessera piena: un filo d'oro cuce la cornice tutto intorno. */
export function CorniceOro() {
  return (
    <svg
      className="pointer-events-none absolute -inset-3 size-[calc(100%+1.5rem)] overflow-visible"
      aria-hidden="true"
    >
      <defs>
        <mask id="cornice" maskUnits="userSpaceOnUse" x="-10" y="-10" width="120%" height="120%">
          <rect
            width="100%"
            height="100%"
            rx="14"
            fill="none"
            stroke="#fff"
            strokeWidth="12"
            pathLength="1"
            className="cuci-cornice"
          />
        </mask>
      </defs>
      <g mask="url(#cornice)" fill="none" strokeLinecap="round" strokeDasharray="10 6">
        <rect
          width="100%"
          height="100%"
          rx="14"
          stroke="#000"
          strokeOpacity=".6"
          strokeWidth="3.4"
          transform="translate(1 2)"
        />
        <rect width="100%" height="100%" rx="14" stroke="#d4a85c" strokeWidth="3.2" />
      </g>
    </svg>
  );
}

/** Pagina a tutto schermo sul denim. Testata e fondo del sito spariscono (vedi globals.css). */
export function Telo({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <main
      data-tutto-schermo
      style={{ "--tela": `url(${asset("/tessera/tela.webp")})` } as React.CSSProperties}
      className={clsx("tela relative min-h-[calc(100*var(--svh,1svh))] text-crema", className)}
    >
      {children}
    </main>
  );
}
