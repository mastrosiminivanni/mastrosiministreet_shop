"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";

const links = [
  { href: "/shop", label: "Shop" },
  { href: "/dove-siamo", label: "Dove siamo" },
  { href: "/chi-siamo", label: "Chi siamo" },
];

/** Menu principale: la pagina in cui sei ha il testo oro e la linea sotto. */
export function NavLinks() {
  const pathname = usePathname().replace(/\/$/, "") || "/";
  return (
    <nav aria-label="Principale">
      <ul className="flex gap-0.5 text-xs font-bold uppercase tracking-wide sm:gap-3 sm:text-sm">
        {links.map((l) => {
          const attivo = pathname === l.href || pathname.startsWith(`${l.href}/`);
          return (
            <li key={l.href}>
              <Link
                href={l.href}
                aria-current={attivo ? "page" : undefined}
                className={clsx(
                  "relative flex min-h-10 items-center whitespace-nowrap border-b-2 px-1.5 after:absolute after:inset-x-0 after:-inset-y-0.5 after:content-['']",
                  attivo ? "border-oro text-oro" : "border-transparent hover:text-oro",
                )}
              >
                {l.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
