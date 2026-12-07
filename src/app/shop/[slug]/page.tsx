import { LiveStato } from "@/components/shop/LiveStato";
import { descrizioneAuto } from "@/lib/seo-capo";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PlateBadge } from "@/components/ui/PlateBadge";
import { PriceBadge } from "@/components/ui/PriceBadge";
import { ProductActions } from "@/components/shop/ProductActions";
import { ProductCard } from "@/components/shop/ProductCard";
import { ProductGallery } from "@/components/shop/ProductGallery";
import { CATEGORY_LABEL, etichettaTaglie, isLastPiece, isSoldOut, isUnique } from "@/data/products";
import { getProductBySlug, getProducts } from "@/lib/catalog";
import { SITE_NAME, SITE_URL } from "@/data/site";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return (await getProducts()).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getProductBySlug((await params).slug);
  if (!p) return {};
  const auto = descrizioneAuto(p);
  const resto = auto.slice(auto.indexOf(":") + 2);
  // la descrizione scritta a mano è corta: si completa con taglie, prezzo e dove trovarlo
  const descrizione =
    p.description && p.description !== auto
      ? `${p.description} ${resto.charAt(0).toUpperCase()}${resto.slice(1)}`
      : auto;
  const foto = p.images.filter((i) => !i.startsWith("placeholder:"));
  return {
    title: `${p.title} a ${p.price}€`,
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

  // Abbinamenti: felpe/camicie suggeriscono pantaloni e viceversa.
  const èSotto = p.category === "pantaloni" || p.category === "jeans";
  const wantPants = !èSotto;
  const tutti = await getProducts();
  const matches = tutti
    .filter(
      (x) =>
        x.slug !== p.slug &&
        !isSoldOut(x) &&
        (wantPants
          ? ["pantaloni", "jeans"].includes(x.category)
          : ["felpa", "camicia", "maglia", "cardigan"].includes(x.category)),
    )
    .slice(0, 4);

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
          brand: { "@type": "Brand", name: SITE_NAME },
          category: CATEGORY_LABEL[p.category],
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
            seller: { "@type": "Organization", name: SITE_NAME, url: `${SITE_URL}/` },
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
    <main className="mx-auto max-w-5xl px-4 py-6">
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
      <nav aria-label="Percorso" className="mb-4 text-sm text-bianco/70">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li>
            <Link href="/" className="hover:text-oro">
              Home
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link href="/shop/" className="hover:text-oro">
              Cosa c&apos;è nel furgone
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="text-bianco">
            {p.title}
          </li>
        </ol>
      </nav>
      <div className="grid gap-8 md:grid-cols-2">
        <div className="relative mx-auto w-full max-w-sm md:max-w-none">
          <ProductGallery product={p} />
          <PriceBadge price={p.price} size="lg" className="absolute right-3 top-3" />
        </div>
        <div>
          <PlateBadge>{CATEGORY_LABEL[p.category]}</PlateBadge>
          <h1 className="titolo mt-3 text-3xl sm:text-5xl">{p.title}</h1>
          {p.isExample && (
            <p className="mt-2 text-xs font-bold uppercase text-oro">Prodotto di esempio</p>
          )}
          <LiveStato id={p.id} daFile={p.daFile} venduto={<p className="mt-3 font-semibold">Venduto</p>}>
            <p className="mt-3 font-semibold">
              {isSoldOut(p)
                ? "Venduto"
                : isLastPiece(p)
                  ? "Ultimo pezzo"
                  : isUnique(p)
                    ? "Pezzo unico: quando lo trovi, è tuo. Domani chissà."
                    : p.tutteLeTaglie
                      ? "Disponibile in tutte le taglie."
                      : `Disponibili: ${p.stock}`}
            </p>
          </LiveStato>
          <dl className="mt-6 divide-y divide-white/10 border-y border-white/10 text-sm">
            <div className="flex justify-between gap-4 py-3">
              <dt className="text-bianco/70">Taglia</dt>
              <dd className="font-semibold">{etichettaTaglie(p)}</dd>
            </div>
            {Object.entries(p.measurements).map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 py-3">
                <dt className="capitalize text-bianco/70">{k}</dt>
                <dd className="font-semibold">{v} cm</dd>
              </div>
            ))}
          </dl>
          <div className="mt-6">
            <LiveStato
              id={p.id}
              daFile={p.daFile}
              venduto={
                <p className="rounded-tag border border-white/20 p-4 font-semibold">
                  Venduto: ti è scappato! Guarda gli altri capi nel furgone.
                </p>
              }
            >
              <ProductActions product={p} />
            </LiveStato>
          </div>
        </div>
      </div>
      {matches.length > 0 && (
        <section className="mt-14" aria-labelledby="abbina">
          <h2 id="abbina" className="titolo text-2xl">
            Abbinalo con
          </h2>
          <ul className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
            {matches.map((m) => (
              <li key={m.id}>
                <ProductCard product={m} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
