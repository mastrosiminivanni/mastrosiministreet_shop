"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";

const links = [
  { href: "/shop", label: "Shop" },
  { href: "/dove-siamo", label: "Dove siamo" },
  { href: "/chi-siamo", label: "Chi siamo" },
];

/** Menu principale: la pagina in cui sei ha la linea oro sotto. */
export function NavLinks() {
  const pathname = usePathname().replace(/\/$/, "") || "/";
  return (
    <nav aria-label="Principale">
      <ul className="flex text-[0.95rem] font-semibold sm:gap-3 sm:text-base">
        {links.map((l) => {
          const attivo = pathname === l.href || pathname.startsWith(`${l.href}/`);
          return (
            <li key={l.href}>
              <Link
                href={l.href}
                aria-current={attivo ? "page" : undefined}
                className={clsx(
                  "flex h-14 items-center whitespace-nowrap border-y-[3px] border-t-transparent px-2 transition-colors sm:px-2.5",
                  attivo
                    ? "border-b-lamina"
                    : "border-b-transparent text-bianco/80 hover:text-bianco",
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
