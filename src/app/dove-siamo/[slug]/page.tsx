import type { Metadata } from "next";
import Link from "next/link";
import clsx from "clsx";
import { Cartello } from "@/components/ui/Cartello";
import { linkTesto, pagina, pulsante } from "@/components/ui/pulsanti";
import { notFound } from "next/navigation";
import { ProductCard } from "@/components/shop/ProductCard";
import { asset } from "@/lib/asset";
import {
  CTA_INSTAGRAM,
  INSTAGRAM_DM_URL,
  MARKETS,
  MARKET_HOURS,
  PROVINCIA,
  mapsUrl,
  nomeComune,
} from "@/data/markets";
import { isSoldOut } from "@/data/products";
import { NEGOZIO_ID, SITE_NAME, SITE_URL, TIPO_NEGOZIO } from "@/data/site";
import { getProducts, getVintedUrl } from "@/lib/catalog";
import { chiusureDa, chiusurePerGoogle, giornoLeggibile, kmTra, romeNow } from "@/lib/market";
import { repartiPresenti, repartoDi } from "@/lib/reparti";

type Props = { params: Promise<{ slug: string }> };

const GIORNI = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function generateStaticParams() {
  return MARKETS.map((m) => ({ slug: m.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const m = MARKETS.find((x) => x.slug === slug);
  if (!m) return {};
  // Le parole che la gente scrive su Google sono "negozi abbigliamento uomo" più il paese: "mercato" resta nella descrizione e nel testo.
  return {
    title: { absolute: `Abbigliamento uomo a ${nomeComune(m)}: negozio su furgone` },
    description: `Felpe, jeans e camicie da uomo, nuovi, dai 25€. A ${nomeComune(m)} il negozio è un furgone: al mercato ogni ${m.dayName.toLowerCase()}, ${MARKET_HOURS.label}, ${m.spot.replace(/( \(|,).*/, "")}.`,
  };
}

/** Una pagina per ogni paese: chi cerca "abbigliamento uomo" più il nome del paese trova giorno, punto e capi. */
export default async function MercatoPage({ params }: Props) {
  const { slug } = await params;
  const m = MARKETS.find((x) => x.slug === slug);
  if (!m) notFound();
  const comune = nomeComune(m);
  // ogni paese parte da un punto diverso del catalogo: le sei pagine non mostrano tutte gli stessi 8 capi (se ce ne sono di più)
  const disponibili = (await getProducts()).filter((p) => !isSoldOut(p));
  const inizio = disponibili.length > 8 ? Math.floor((MARKETS.indexOf(m) * disponibili.length) / MARKETS.length) : 0;
  const capi = [...disponibili.slice(inizio), ...disponibili.slice(0, inizio)].slice(0, 8);
  // "felpe da 25€, camicie da 30€": prezzi veri, letti dal catalogo a ogni pubblicazione
  const prezzi = repartiPresenti(disponibili)
    .filter((r) => r.id !== "altro")
    .map((r) => {
      const minimo = Math.min(...disponibili.filter((p) => repartoDi(p) === r.id).map((p) => p.price));
      return `${r.nome.toLowerCase()} da ${minimo}€`;
    });
  const vinted = await getVintedUrl();
  const chiusure = chiusureDa(romeNow(), m);
  const altri = MARKETS.filter((x) => x.slug !== m.slug)
    .map((x) => ({ ...x, km: kmTra(m, x) }))
    .sort((a, b) => a.km - b.km);
  const vicino = altri[0];
  const domani = MARKETS.find((x) => x.day === m.day + 1);
  const ripiego = !domani
    ? `Il lunedì il giro riparte da ${nomeComune(MARKETS[0])}. Il mercato più vicino è quello di ${nomeComune(vicino)}, ogni ${vicino.dayName.toLowerCase()}.`
    : domani.slug === vicino.slug
      ? `Il giorno dopo, ${domani.dayName.toLowerCase()}, siamo a ${nomeComune(domani)}, il mercato più vicino.`
      : `Il giorno dopo, ${domani.dayName.toLowerCase()}, siamo a ${nomeComune(domani)}. Il mercato più vicino è quello di ${nomeComune(vicino)}, ogni ${vicino.dayName.toLowerCase()}.`;

  const luogo = {
    "@context": "https://schema.org",
    "@type": TIPO_NEGOZIO,
    name: `${SITE_NAME} al mercato di ${comune}`,
    url: `${SITE_URL}/dove-siamo/${m.slug}/`,
    image: `${SITE_URL}/og.jpg`,
    priceRange: "€",
    parentOrganization: { "@type": TIPO_NEGOZIO, "@id": NEGOZIO_ID, name: SITE_NAME, url: `${SITE_URL}/` },
    address: {
      "@type": "PostalAddress",
      streetAddress: m.spot,
      addressLocality: comune,
      addressRegion: PROVINCIA.sigla,
      addressCountry: "IT",
    },
    geo: { "@type": "GeoCoordinates", latitude: m.lat, longitude: m.lng },
    hasMap: mapsUrl(m),
    openingHoursSpecification: {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: GIORNI[m.day],
      opens: MARKET_HOURS.start,
      closes: MARKET_HOURS.end,
    },
    ...(chiusure.length > 0 && { specialOpeningHoursSpecification: chiusurePerGoogle(chiusure) }),
  };
  const briciole = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
      { "@type": "ListItem", position: 2, name: "Dove siamo", item: `${SITE_URL}/dove-siamo/` },
      { "@type": "ListItem", position: 3, name: comune },
    ],
  };

  return (
    <main className={clsx(pagina, "pt-3 md:pt-6")}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(luogo) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(briciole) }} />
      <nav aria-label="Percorso" className="text-[0.95rem] text-bianco/80">
        <ol className="flex min-h-11 flex-wrap items-center gap-2">
          <li>
            <Link href="/" className="hover:text-oro">
              Home
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link href="/dove-siamo/" className="hover:text-oro">
              Dove siamo
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page">{comune}</li>
        </ol>
      </nav>
      <div className="mt-2 grid gap-8 md:mt-6 md:grid-cols-[3fr_2fr] md:items-start md:gap-14">
        <div>
          <h1 className="font-bold leading-tight">
            <span className="block text-2xl sm:text-4xl">Abbigliamento uomo a </span>
            <Cartello nome={comune} className="mt-3 max-w-full text-[clamp(1.9rem,9.5vw,4.5rem)] md:text-[clamp(2.4rem,5vw,4.5rem)]" />
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-bianco/90">
            Cerchi un negozio di abbigliamento uomo a {comune}? Il nostro è un furgone. Ogni{" "}
            <strong>{m.dayName.toLowerCase()}</strong>, dalle {MARKET_HOURS.from} alle {MARKET_HOURS.to},{" "}
            {SITE_NAME} è al mercato settimanale di {comune}, in {PROVINCIA.nome}. Trovi felpe, jeans, pantaloni,
            maglie, cardigan e camicie da uomo, tutti nuovi, dai 25€: li provi al banco e li porti a casa.
          </p>
        </div>
        <div className="rounded-tag bg-banco p-5 sm:p-7">
          <dl className="divide-y divide-white/15">
            <Riga voce="Giorno">Ogni {m.dayName.toLowerCase()}</Riga>
            <Riga voce="Orario">
              {MARKET_HOURS.from}-{MARKET_HOURS.to}
            </Riga>
            <Riga voce="Dove">
              {m.spot}, {comune} ({PROVINCIA.sigla})
            </Riga>
            {chiusure.length > 0 && (
              <Riga voce="Chiusi">{chiusure.map((c) => `${giornoLeggibile(c.date)} (${c.reason})`).join(", ")}</Riga>
            )}
          </dl>
          <p className="mt-3 text-[0.95rem] text-bianco/80">
            Il punto esatto lo mettiamo ogni mattina nelle storie Instagram.
          </p>
          <div className="mt-5 flex flex-col gap-3">
            <a href={mapsUrl(m)} target="_blank" rel="noopener noreferrer" className={pulsante.pieno}>
              Portami al mercato
            </a>
            <a href={asset("/calendario.ics")} className={pulsante.linea}>
              Aggiungi al calendario
            </a>
            <a href={INSTAGRAM_DM_URL} rel="noopener" className={clsx(linkTesto, "py-2 text-center")}>
              {CTA_INSTAGRAM}
            </a>
          </div>
        </div>
      </div>

      {capi.length > 0 && (
        <section className="mt-14 md:mt-20" aria-labelledby="capi">
          <h2 id="capi" className="titolo text-[1.7rem] sm:text-4xl">
            Cosa trovi nel furgone a {comune}
          </h2>
          <ul className="mt-5 grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 md:grid-cols-4">
            {capi.map((p) => (
              <li key={p.id} className="min-w-0">
                <ProductCard product={p} />
              </li>
            ))}
          </ul>
          <Link href="/shop/" className={clsx(pulsante.linea, "mt-8 w-full sm:w-auto")}>
            Guarda tutti i capi
          </Link>
        </section>
      )}

      <section className="mt-14 max-w-3xl md:mt-20" aria-labelledby="domande">
        <h2 id="domande" className="titolo text-[1.7rem] sm:text-4xl">
          Prima di venire a {comune}
        </h2>
        <div className="mt-5 grid gap-6 text-lg leading-relaxed text-bianco/85">
          <div>
            <h3 className="font-bold text-bianco">Avete un negozio fisso a {comune}?</h3>
            <p className="mt-1">
              No, il negozio è il furgone: a {comune} ci trovi solo il {m.dayName.toLowerCase()} mattina. Gli altri giorni
              siamo in un altro paese della {PROVINCIA.nome}.
            </p>
          </div>
          {prezzi.length > 0 && (
            <div>
              <h3 className="font-bold text-bianco">Quanto costano i capi?</h3>
              <p className="mt-1">
                Li vedi sul sito prima di venire: {prezzi.join(", ")}. Il prezzo di ogni capo è scritto nella sua scheda.
              </p>
            </div>
          )}
          <div>
            <h3 className="font-bold text-bianco">E se il {m.dayName.toLowerCase()} mattina non posso?</h3>
            <p className="mt-1">
              Scrivici su Instagram: ti teniamo da parte il capo e lo ritiri al furgone. Se vuoi riceverlo a casa, guarda il{" "}
              <a href={vinted} target="_blank" rel="noopener noreferrer" className={linkTesto}>
                nostro profilo Vinted
              </a>
              .
            </p>
          </div>
        </div>
      </section>

      <section className="mt-14 md:mt-20" aria-labelledby="altri">
        <h2 id="altri" className="titolo text-[1.7rem] sm:text-4xl">
          Gli altri mercati in {PROVINCIA.nome}
        </h2>
        <p className="mt-3 max-w-3xl text-lg text-bianco/85">
          Hai perso il {m.dayName.toLowerCase()} a {comune}? {ripiego} Le distanze qui sotto sono in linea d&apos;aria.
        </p>
        <ul className="mt-5 max-w-3xl border-t border-white/15">
          {altri.map((x) => (
            <li key={x.slug} className="border-b border-white/15">
              <Link href={`/dove-siamo/${x.slug}/`} className="flex min-h-14 items-center gap-3 py-2 hover:text-oro">
                <span className="w-24 shrink-0 text-bianco/80">{x.dayName}</span>
                <strong className="flex-1">{nomeComune(x)}</strong>
                <span className="text-bianco/80">circa {Math.round(x.km)} km</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}

function Riga({ voce, children }: { voce: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-4 py-3 first:pt-0">
      <dt className="w-16 shrink-0 text-bianco/80">{voce}</dt>
      <dd className="font-semibold">{children}</dd>
    </div>
  );
}
