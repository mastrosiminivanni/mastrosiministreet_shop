import type { Metadata } from "next";
import Link from "next/link";
import clsx from "clsx";
import { InstagramLogo, Plus } from "@phosphor-icons/react/dist/ssr";
import { linkTesto, pagina, pulsante } from "@/components/ui/pulsanti";
import { Dato } from "@/components/legal/Segnaposto";
import { AZIENDA, dato } from "@/data/azienda";
import {
  INSTAGRAM_DM_URL,
  INSTAGRAM_URL,
  MARKETS,
  MARKET_HOURS,
  PROVINCIA,
  SUNDAY_NOTE,
  CTA_INSTAGRAM,
  nomeComune,
} from "@/data/markets";
import { getVintedUrl } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Contatti e domande frequenti",
  description:
    "Come comprare un capo, a che ora siamo al mercato e come contattarci: il modo più veloce è Instagram.",
};

const faq = (vinted: string) => [
  {
    d: "Come compro?",
    r: (
      <>
        Ci sono tre modi. <strong>Al furgone:</strong> vieni nel mercato del giorno, provi e porti a
        casa. <strong>Su Instagram:</strong> scrivici in chat con il nome del capo e ci mettiamo
        d&apos;accordo. <strong>Su Vinted:</strong> trovi i nostri capi sul{" "}
        <a href={vinted} target="_blank" rel="noopener noreferrer" className={linkTesto}>
          profilo Vinted
        </a>
        ; se non c&apos;è la taglia che cerchi, chiedicela su Instagram e la carichiamo noi per te.
        Dal sito non si acquista: serve a farti vedere cosa c&apos;è e dove siamo.
      </>
    ),
  },
  {
    d: "I capi sono nuovi o usati?",
    r: <>Sono tutti capi nuovi, mai usati.</>,
  },
  {
    d: "Spedite?",
    r: (
      <>
        Dal sito no: qui vedi cosa c&apos;è e dove siamo.
        I capi si prendono al furgone nel mercato del giorno, oppure si prenotano su Instagram e si ritirano al furgone.
        Se vuoi riceverli a casa, guarda il nostro profilo Vinted: lì si compra con la spedizione di Vinted.
      </>
    ),
  },
  {
    d: "Avete un negozio fisso?",
    r: (
      <>
        No, il nostro negozio di abbigliamento uomo è un furgone. Dalle {MARKET_HOURS.from} alle {MARKET_HOURS.to} siamo
        in un paese diverso della {PROVINCIA.nome}:{" "}
        {MARKETS.map((m, i) => (
          <span key={m.slug}>
            {m.dayName.toLowerCase()} a{" "}
            <Link href={`/dove-siamo/${m.slug}/`} className={linkTesto}>
              {nomeComune(m)}
            </Link>
            {i < MARKETS.length - 2 ? ", " : i === MARKETS.length - 2 ? " e " : "."}
          </span>
        ))}
      </>
    ),
  },
  {
    d: "Dove siete oggi?",
    r: (
      <>
        Lo trovi in{" "}
        <Link href="/dove-siamo" className={linkTesto}>
          Dove siamo
        </Link>
        : il paese del giorno, il punto e la mappa.
      </>
    ),
  },
  {
    d: "A che ora siete al mercato?",
    r: (
      <>
        Dal lunedì al sabato dalle {MARKET_HOURS.from} alle {MARKET_HOURS.to}. {SUNDAY_NOTE}
      </>
    ),
  },
  {
    d: "Come faccio a sapere se un capo è ancora disponibile?",
    r: (
      <>
        Scrivici su Instagram con il nome del capo. Sono pezzi in quantità limitata: quando lo
        trovi, è tuo. Domani chissà.
      </>
    ),
  },
  {
    d: "Quali taglie e misure avete?",
    r: (
      <>
        Ogni scheda indica le taglie e, quando ci sono, le misure in centimetri. Il banco ha roba per ragazzi e per
        adulti.
      </>
    ),
  },
];

/** "lunedì a Rutigliano, martedì a Noci … e sabato a Castellana Grotte" */
const GIRO = MARKETS.map((m) => `${m.dayName.toLowerCase()} a ${nomeComune(m)}`)
  .join(", ")
  .replace(/, ([^,]*)$/, " e $1");

/** Le stesse risposte in testo semplice, per i dati strutturati (Google e le AI le citano nelle risposte). */
const faqTesto = (vinted: string) => [
  {
    d: "Come compro?",
    t: `Ci sono tre modi. Al furgone: vieni nel mercato del giorno, provi e porti a casa. Su Instagram: scrivici in chat con il nome del capo e ci mettiamo d'accordo. Su Vinted: trovi i nostri capi sul profilo ${vinted}; se non c'è la taglia che cerchi, chiedicela su Instagram e la carichiamo noi per te. Dal sito non si acquista: serve a farti vedere cosa c'è e dove siamo.`,
  },
  { d: "I capi sono nuovi o usati?", t: "Sono tutti capi nuovi, mai usati." },
  {
    d: "Spedite?",
    t: "Dal sito no: qui vedi cosa c'è e dove siamo. I capi si prendono al furgone nel mercato del giorno, oppure si prenotano su Instagram e si ritirano al furgone. Se vuoi riceverli a casa, guarda il nostro profilo Vinted: lì si compra con la spedizione di Vinted.",
  },
  {
    d: "Avete un negozio fisso?",
    t: `No, il nostro negozio di abbigliamento uomo è un furgone. Dalle ${MARKET_HOURS.from} alle ${MARKET_HOURS.to} siamo in un paese diverso della ${PROVINCIA.nome}: ${GIRO}.`,
  },
  { d: "Dove siete oggi?", t: "Lo trovi nella pagina Dove siamo: il paese del giorno, il punto e la mappa." },
  {
    d: "A che ora siete al mercato?",
    t: `Dal lunedì al sabato dalle ${MARKET_HOURS.from} alle ${MARKET_HOURS.to}. ${SUNDAY_NOTE}`,
  },
  {
    d: "Come faccio a sapere se un capo è ancora disponibile?",
    t: "Scrivici su Instagram con il nome del capo. Sono pezzi in quantità limitata: quando lo trovi, è tuo. Domani chissà.",
  },
  {
    d: "Quali taglie e misure avete?",
    t: "Ogni scheda indica le taglie e, quando ci sono, le misure in centimetri. Il banco ha roba per ragazzi e per adulti.",
  },
];

export default async function ContattiPage() {
  const vinted = await getVintedUrl();
  const FAQ = faq(vinted);
  const email = dato(AZIENDA.email);
  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqTesto(vinted).map((f) => ({
      "@type": "Question",
      name: f.d,
      acceptedAnswer: { "@type": "Answer", text: f.t },
    })),
  };
  return (
    <main className={clsx(pagina, "grid gap-12 pt-6 md:grid-cols-[2fr_3fr] md:gap-16 md:pt-10")}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />
      <div className="md:sticky md:top-20 md:self-start">
        <h1 className="titolo text-[2.6rem] sm:text-6xl">Scrivici</h1>
        <p className="mt-3 text-lg text-bianco/90">Il modo più veloce per parlare con noi è Instagram.</p>
        <div className="mt-6 flex flex-col gap-3">
          <a href={INSTAGRAM_DM_URL} rel="noopener" className={pulsante.pieno}>
            <InstagramLogo size={24} weight="bold" aria-hidden="true" />
            {CTA_INSTAGRAM}
          </a>
          <a href={INSTAGRAM_URL} rel="noopener" className={pulsante.linea}>
            @mastrosiministreet_shop
          </a>
        </div>
        {email && (
          <p className="mt-5 text-bianco/85">
            Email:{" "}
            <a className={linkTesto} href={`mailto:${email}`}>
              {email}
            </a>
          </p>
        )}
      </div>

      <div>
        <h2 className="titolo text-[1.7rem] sm:text-4xl">Domande frequenti</h2>
        <div className="mt-4 divide-y divide-white/15 border-y border-white/15">
          {FAQ.map((f) => (
            <details key={f.d} className="group">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-3 text-lg font-bold leading-snug hover:text-oro">
                {f.d}
                <Plus
                  size={22}
                  weight="bold"
                  aria-hidden="true"
                  className="shrink-0 text-oro transition-transform group-open:rotate-45"
                />
              </summary>
              <p className="max-w-2xl pb-5 leading-relaxed text-bianco/85">{f.r}</p>
            </details>
          ))}
        </div>
        <p className="mt-6 text-[0.95rem] text-bianco/80">
          Dati dell&apos;azienda e note legali:{" "}
          <Link href="/legal/note-legali/" className={linkTesto}>
            Note legali
          </Link>
          . {!email && <Dato v={AZIENDA.email} />}
        </p>
      </div>
    </main>
  );
}
