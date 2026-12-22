import Image from "next/image";
import Link from "next/link";
import clsx from "clsx";
import { isSoldOut, type Product } from "@/data/products";
import { asset } from "@/lib/asset";
import { repartiPresenti, repartoDi } from "@/lib/reparti";
import { pagina } from "@/components/ui/pulsanti";

/** I ripiani del furgone: ogni reparto con quanti capi ci sono adesso. Porta allo shop già filtrato. */
export function Reparti({ products }: { products: Product[] }) {
  const inVendita = products.filter((p) => !p.isExample && !isSoldOut(p));
  const reparti = repartiPresenti(inVendita).filter((r) => r.id !== "altro");
  if (reparti.length < 2) return null;
  return (
    <section aria-labelledby="reparti" className={clsx(pagina, "pt-12 md:pt-20")}>
      <h2 id="reparti" className="titolo text-[1.7rem] sm:text-5xl">
        Cosa cerchi?
      </h2>
      <ul className="mt-4 border-t border-white/20 md:mt-8 md:grid md:grid-cols-2 md:gap-x-12 lg:grid-cols-3">
        {reparti.map((r) => {
          // il capo più economico no, il più recente sì: è quello che rappresenta meglio il ripiano
          const capo = inVendita.find((p) => repartoDi(p) === r.id)!;
          const foto = capo.thumbs?.[0] ?? capo.images[0];
          return (
            <li key={r.id} className="border-b border-white/20">
              <Link href={`/shop/?reparto=${r.id}`} className="group flex items-center gap-4 py-3">
                <span className="relative h-20 w-[3.75rem] shrink-0 overflow-hidden rounded-tag bg-banco">
                  {!foto.startsWith("placeholder:") && (
                    <Image
                      src={foto.startsWith("/") ? asset(foto) : foto}
                      alt=""
                      fill
                      sizes="60px"
                      className="object-cover"
                    />
                  )}
                </span>
                <span className="flex-1 text-lg font-bold leading-tight group-hover:text-oro md:text-xl">
                  {r.nome}
                </span>
                <span className="text-bianco/70">
                  {r.n} {r.n === 1 ? "capo" : "capi"}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
