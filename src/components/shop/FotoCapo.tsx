"use client";

import Image from "next/image";
import { useState } from "react";
import clsx from "clsx";
import { asset } from "@/lib/asset";
import type { Category } from "@/data/products";

/**
 * Foto del capo, 3:4 come sono scattate: il capo si vede tutto, maniche comprese.
 * Le foto più larghe (per esempio fronte e retro affiancati) non si tagliano: restano intere su fondo nero.
 * Con "placeholder:*" disegna una gruccia, finché non c'è la foto vera.
 */
export function FotoCapo({
  src,
  alt,
  category,
  className,
  priority,
  sizes = "(max-width: 768px) 50vw, 25vw",
}: {
  src: string;
  alt: string;
  category: Category;
  className?: string;
  priority?: boolean;
  sizes?: string;
}) {
  const [larga, setLarga] = useState(false);
  const misura = (img: HTMLImageElement | null) => {
    if (img?.complete && img.naturalHeight) setLarga(img.naturalWidth / img.naturalHeight > 0.86);
  };

  if (src.startsWith("placeholder:"))
    return (
      <div
        role="img"
        aria-label={alt}
        className={clsx("flex aspect-[3/4] items-center justify-center bg-banco", className)}
        style={{
          backgroundImage:
            category === "camicia"
              ? "repeating-linear-gradient(90deg,color-mix(in srgb,var(--bianco) 4%,transparent) 0 10px,transparent 10px 24px)"
              : undefined,
        }}
      >
        <svg viewBox="0 0 100 60" className="w-1/2 text-oro/70" aria-hidden="true">
          <path
            d="M50 20c0-5 7-5 7-10a7 7 0 1 0-14 0M50 20 8 50h84Z"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    );

  return (
    <div
      className={clsx(
        "relative aspect-[3/4] overflow-hidden",
        larga ? "bg-black" : "bg-banco",
        className,
      )}
    >
      <Image
        ref={misura}
        src={src.startsWith("/") ? asset(src) : src}
        alt={alt}
        fill
        sizes={sizes}
        onLoad={(e) => misura(e.currentTarget)}
        className={larga ? "object-contain" : "object-cover"}
        priority={priority}
      />
    </div>
  );
}
