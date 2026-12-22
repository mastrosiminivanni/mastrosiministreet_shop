import clsx from "clsx";

/**
 * Il cartello di località con il nome del paese. `finito`: barrato come il cartello di fine paese,
 * quando il mercato di oggi è già chiuso.
 */
export function Cartello({
  nome,
  finito = false,
  className,
}: {
  nome: string;
  finito?: boolean;
  className?: string;
}) {
  return (
    <span className={clsx("cartello", className)} data-finito={finito}>
      {nome}
    </span>
  );
}
