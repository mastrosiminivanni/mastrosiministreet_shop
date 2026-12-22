import type { Metadata, Viewport } from "next";
import { Poppins } from "next/font/google";
import "./globals.css";
import { JsonLd } from "@/components/JsonLd";
import { SITE_NAME, SITE_URL } from "@/data/site";
import { CookieBanner } from "@/components/CookieBanner";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { StickyBar } from "@/components/layout/StickyBar";
import { WebMcp } from "@/components/WebMcp";
import { SCRIPT_TEMA } from "@/lib/theme";
import { SCRIPT_SCENA } from "@/lib/scena";

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

// La gente cerca "abbigliamento uomo" più la zona, non "mercato": il titolo della home dice quello (il nome completo sta nell'H1).
const titolo = "Mastrosimini: abbigliamento uomo in provincia di Bari";
const descrizione =
  "Negozio di abbigliamento uomo su furgone: felpe, jeans e camicie nuovi, dai 25€. Ogni giorno in un paese diverso: guarda dove siamo oggi e cosa c'è dentro.";

export const metadata: Metadata = {
  metadataBase: new URL(`${SITE_URL}/`),
  title: { default: titolo, template: `%s - ${SITE_NAME}` },
  description: descrizione,
  alternates: { canonical: "./" },
  // verifica della proprietà del sito in Google Search Console (non è un segreto)
  verification: { google: "-B4T-FXAKG18Z9eQBnlstT2aVRf6yHMPGX33HZp6300" },
  openGraph: {
    type: "website",
    locale: "it_IT",
    siteName: SITE_NAME,
    // titolo e descrizione li prende da ogni pagina: così un paese condiviso su WhatsApp mostra il suo nome
    images: [
      {
        url: "og.jpg",
        width: 1200,
        height: 630,
        alt: "Il furgone di Mastrosimini Street Shop, nero e oro",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
  },
};

export const viewport: Viewport = {
  themeColor: "#0c0c0c",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="it"
      data-theme="dark"
      suppressHydrationWarning
      className={`${poppins.variable} h-full`}
    >
      <head>
        {/* finché GitHub non attiva "Enforce HTTPS": chi arriva in http va subito sulla versione sicura (quella canonica) */}
        <script
          dangerouslySetInnerHTML={{
            __html: `if(location.protocol==="http:"&&location.hostname.endsWith("mastrosiminishop.it"))location.replace("https://mastrosiminishop.it"+location.pathname+location.search+location.hash)`,
          }}
        />
        <script dangerouslySetInnerHTML={{ __html: `${SCRIPT_TEMA};${SCRIPT_SCENA}` }} />
      </head>
      <body className="min-h-full flex flex-col">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-oro focus:p-3 focus:text-tinta"
        >
          Vai al contenuto
        </a>
        <JsonLd />
        <Header />
        <div id="main" className="flex-1">
          {children}
        </div>
        <Footer />
        <StickyBar />
        <CookieBanner />
        <WebMcp />
        {/* spazio per non far coprire il fondo pagina dalla barra fissa (solo telefono) */}
        <div className="h-16 md:hidden" aria-hidden="true" />
      </body>
    </html>
  );
}
