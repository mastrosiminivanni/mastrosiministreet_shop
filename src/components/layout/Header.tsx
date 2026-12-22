import Image from "next/image";
import Link from "next/link";
import { asset } from "@/lib/asset";
import { NavLinks } from "./NavLinks";
import { ThemeToggle } from "./ThemeToggle";

export function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-nero/95 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 pl-4 pr-2 sm:px-6">
        <Link
          href="/"
          aria-label="Mastrosimini Street Shop, home"
          className="flex items-center gap-2.5 rounded-full"
        >
          <Image
            src={asset("/brand/logo-96.webp")}
            alt=""
            width={42}
            height={42}
            className="rounded-full"
          />
          <span className="titolo hidden text-base md:block">Mastrosimini</span>
        </Link>
        <div className="flex items-center gap-1 sm:gap-3">
          <NavLinks />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
