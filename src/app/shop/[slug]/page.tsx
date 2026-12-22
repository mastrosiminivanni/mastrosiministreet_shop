import { LiveStato } from "@/components/shop/LiveStato";
import { descrizioneBreve, titoloCapo } from "@/lib/seo-capo";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import clsx from "clsx";
import { CaretLeft } from "@phosphor-icons/react/dist/ssr";
import { PrendiCapo } from "@/components/shop/PrendiCapo";
import { pagina } from "@/components/ui/pulsanti";
import { ProductCard } from "@/components/shop/ProductCard";
import { ProductGallery } from "@/components/shop/ProductGallery";
import { etichettaTaglie, isLastPiece, isSoldOut, isUnique } from "@/data/products";
import { getProductBySlug, getProducts, getVintedUrl } from "@/lib/catalog";
import { nomeReparto, repartoDi } from "@/lib/reparti";
import { destinazioneVinted } from "@/lib/vinted";
import { NEGOZIO_ID, SITE_NAME, SITE_URL, TIPO_NEGOZIO } from "@/data/site";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return (await getProducts()).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getProductBySlug((await params).slug);
  if (!p) return {};
  const descrizione = descrizioneBreve(p);
  const foto = p.images.filter((i) => !i.startsWith("placeholder:"));
  return {
    // senza il nome del negozio in coda: Google taglia i titoli lunghi e il prezzo sparirebbe
    title: { absolute: titoloCapo(p) },
    description: descrizione,
    openGraph: {
      title: p.title,
      description: descrizione,
      type: "website",
      ...(foto[0] && { images: [{ url: foto[0] }] }),
    },
  };
}

export default async function ProductPage({ params }: Props) {
  const p = await getProductBySlug((await params).slug);
  if (!p) notFound();

  // Abbinamenti: a un pantalone si abbina un sopra, a tutto il resto un pantalone.
  const èSotto = repartoDi(p) === "pantaloni";
  const matches = (await getProducts())
    .filter((x) => x.slug !== p.slug && !isSoldOut(x) && (repartoDi(x) === "pantaloni") !== èSotto)
    .slice(0, 4);
  const vinted = destinazioneVinted(p, await getVintedUrl());

  // Dati strutturati "Prodotto" solo per i capi veri (con foto vere): niente dati finti per Google.
  const foto = p.images.filter((i) => !i.startsWith("placeholder:"));
  const jsonLd =
    !p.isExample && foto.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "Product",
          name: p.title,
          description: p.description ?? `${p.title}, ${p.tutteLeTaglie ? "tutte le taglie" : `taglia ${etichettaTaglie(p)}`}.`,
          image: foto.map((f) => (f.startsWith("http") ? f : `${SITE_URL}${f}`)),
          sku: p.id,
          url: `${SITE_URL}/shop/${p.slug}/`,
          category: nomeReparto(repartoDi(p)),
          size: etichettaTaglie(p),
          audience: { "@type": "PeopleAudience", suggestedGender: "male" },
          ...(Object.keys(p.measurements).length > 0 && {
            additionalProperty: Object.entries(p.measurements).map(([k, v]) => ({
              "@type": "PropertyValue",
              name: k,
              value: v,
              unitCode: "CMT",
            })),
          }),
          offers: {
            "@type": "Offer",
            priceCurrency: "EUR",
            price: p.price,
            itemCondition: "https://schema.org/NewCondition",
            availability: isSoldOut(p)
              ? "https://schema.org/SoldOut"
              : "https://schema.org/InStock",
            url: `${SITE_URL}/shop/${p.slug}/`,
            seller: { "@type": TIPO_NEGOZIO, "@id": NEGOZIO_ID, name: SITE_NAME, url: `${SITE_URL}/` },
          },
        }
      : null;
  const briciole = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
      { "@type": "ListItem", position: 2, name: "Cosa c'è nel furgone", item: `${SITE_URL}/shop/` },
      { "@type": "ListItem", position: 3, name: p.title },
    ],
  };

  return (
    <main className={clsx(pagina, "pt-3 md:pt-6")}>
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      )}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(briciole) }}
      />
      <nav aria-label="Percorso" className="text-[0.95rem] text-bianco/80">
        <ol className="flex items-center gap-2 whitespace-nowrap">
          <li className="hidden md:block">
            <Link href="/" className="hover:text-oro">
              Home
            </Link>
          </li>
          <li aria-hidden="true" className="hidden md:block">/</li>
          <li>
            <Link href="/shop/" className="flex min-h-11 items-center gap-1 hover:text-oro">
              <CaretLeft size={16} weight="bold" className="md:hidden" aria-hidden="true" />
              Cosa c&apos;è nel furgone
            </Link>
          </li>
          <li aria-hidden="true" className="hidden md:block">/</li>
          <li aria-current="page" className="hidden min-w-0 truncate md:block">
            {p.title}
          </li>
        </ol>
      </nav>
      <div className="mt-1 grid grid-cols-[minmax(0,1fr)] gap-4 md:mt-3 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] md:gap-12">
        <div className="-mx-4 sm:-mx-6 md:mx-0">
          <ProductGallery product={p} />
        </div>
        <div className="md:sticky md:top-20 md:self-start">
          <h1 className="text-[1.6rem] font-bold leading-tight tracking-tight sm:text-4xl">{p.title}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
            <p className="rounded-full bg-lamina px-4 py-1.5 text-2xl font-extrabold leading-none tracking-tight text-inchiostro sm:text-3xl">
              <span className="sr-only">Prezzo </span>
              {p.price}€
            </p>
            <LiveStato id={p.id} daFile={p.daFile} venduto={<p className="font-semibold">Venduto</p>}>
              <p className="font-semibold">
                {isSoldOut(p)
                  ? "Venduto"
                  : isLastPiece(p)
                    ? "Ultimo pezzo"
                    : isUnique(p)
                      ? "Pezzo unico"
                      : p.tutteLeTaglie
                        ? "Nuovo, in tutte le taglie"
                        : `Ne abbiamo ${p.stock}`}
              </p>
            </LiveStato>
          </div>
          {p.isExample && <p className="mt-2 text-sm font-semibold text-oro">Prodotto di esempio</p>}

          <div className="mt-6">
            <PrendiCapo product={p} vinted={vinted} />
          </div>

          {p.description && (
            <div className="mt-6">
              <h2 className="text-lg font-bold">Com&apos;è fatto</h2>
              <p className="mt-1.5 whitespace-pre-line leading-relaxed text-bianco/85">{p.description}</p>
            </div>
          )}
          {Object.keys(p.measurements).length > 0 && (
            <div className="mt-6">
              <h2 className="text-lg font-bold">Misure</h2>
              <dl className="mt-1.5 divide-y divide-white/15">
                {Object.entries(p.measurements).map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4 py-2.5">
                    <dt className="capitalize text-bianco/80">{k}</dt>
                    <dd className="font-semibold">{v} cm</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>
      </div>
      {matches.length > 0 && (
        <section className="mt-14 md:mt-20" aria-labelledby="abbina">
          <h2 id="abbina" className="titolo text-[1.7rem] sm:text-4xl">
            Abbinalo con
          </h2>
          <ul className="mt-5 grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 md:grid-cols-4">
            {matches.map((m) => (
              <li key={m.id} className="min-w-0">
                <ProductCard product={m} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
