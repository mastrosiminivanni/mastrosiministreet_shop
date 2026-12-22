import type { Metadata } from "next";
import Link from "next/link";
import clsx from "clsx";
import { ShopBrowser } from "@/components/shop/ShopBrowser";
import { linkTesto, pagina } from "@/components/ui/pulsanti";
import { isSoldOut } from "@/data/products";
import { SITE_NAME, SITE_URL } from "@/data/site";
import { getProducts } from "@/lib/catalog";

export const metadata: Metadata = {
  title: { absolute: "Abbigliamento uomo nuovo: felpe, jeans, maglie e camicie" },
  description:
    "Felpe, jeans, pantaloni, maglie e camicie da uomo, nuovi, dai 25€. Li trovi al furgone nei mercati in provincia di Bari o li prenoti su Instagram.",
};

export default async function ShopPage() {
  const products = await getProducts();
  // Elenco dei capi veri in vendita: aiuta Google a capire che questa pagina è il catalogo.
  const veri = products.filter((p) => !p.isExample && !isSoldOut(p));
  const elenco = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Cosa c'è nel furgone",
    url: `${SITE_URL}/shop/`,
    isPartOf: { "@type": "WebSite", name: SITE_NAME, url: `${SITE_URL}/` },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: veri.length,
      itemListElement: veri.map((p, i) => ({
        "@type": "ListItem",
        position: i + 1,
        url: `${SITE_URL}/shop/${p.slug}/`,
        name: p.title,
      })),
    },
  };
  return (
    <main className={clsx(pagina, "pt-6 md:pt-10")}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(elenco) }} />
      <h1 className="titolo text-[2.1rem] sm:text-6xl">Cosa c&apos;è nel furgone</h1>
      <div className="mt-3 md:mt-6">
        <ShopBrowser products={products} />
      </div>
      {/* sta in fondo: chi apre lo shop vuole vedere subito i capi, non leggere */}
      <p className="mt-14 max-w-2xl text-lg leading-relaxed text-bianco/85">
        Felpe, jeans, pantaloni, maglie e camicie da uomo, tutti nuovi. Molti sono pezzi unici: quando trovi
        quello giusto, è tuo. Domani chissà. Passa al furgone nei{" "}
        <Link href="/dove-siamo/" className={linkTesto}>
          mercati della settimana
        </Link>{" "}
        oppure prenotalo scrivendoci su Instagram.
      </p>
    </main>
  );
}
