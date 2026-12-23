import type { Metadata } from "next";
import { PaginaBanco } from "@/components/tessera/PaginaBanco";
import { asset } from "@/lib/asset";

// Pagina riservata: non va su Google e non è linkata da nessuna parte. Si mette sulla schermata Home del telefono del banco.
export const metadata: Metadata = {
  title: "Banco",
  robots: { index: false, follow: false },
  manifest: asset("/banco.webmanifest"),
  appleWebApp: { capable: true, title: "Banco", statusBarStyle: "black" },
};

export default function Page() {
  return <PaginaBanco />;
}
