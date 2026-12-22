import clsx from "clsx";
import { pagina } from "@/components/ui/pulsanti";

/** Contenitore delle pagine di testo (privacy, cookie, note legali). */
export function LegalPage({
  titolo,
  aggiornato,
  children,
}: {
  titolo: string;
  aggiornato: string;
  children: React.ReactNode;
}) {
  return (
    <main className={clsx(pagina, "pt-6 md:pt-10")}>
      <h1 className="titolo text-[2rem] sm:text-5xl">{titolo}</h1>
      <p className="mt-2 text-[0.95rem] text-bianco/80">Ultimo aggiornamento: {aggiornato}</p>
      <div className="mt-8 max-w-3xl space-y-5 leading-relaxed text-bianco/90 [&_a]:text-oro [&_a]:underline [&_h2]:mt-10 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-bianco [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-1">
        {children}
      </div>
    </main>
  );
}
