# Mastrosimini Street Shop

Sito di **Mastrosimini Street Shop**: il mercato ambulante di abbigliamento uomo con il furgone che gira un paese diverso ogni giorno.
Instagram: [@mastrosiministreet_shop](https://www.instagram.com/mastrosiministreet_shop/).

Sito live: https://mastrosiminishop.it/ (GitHub Pages con dominio proprio; il vecchio indirizzo github.io rimanda lì)

Non è un negozio online: si compra al furgone o scrivendo su Instagram. Il sito mostra i capi, i prezzi e dove siamo oggi.

## Avvio in locale

```bash
export PATH=$HOME/.local/node/bin:$PATH     # Node è installato in ~/.local/node
npm install
npm run dev                                  # http://localhost:3000
```

Altri comandi: `npm run lint`, `npm run build`, `npm test` (logica orari), `npm run test:e2e` (percorso principale su telefono + accessibilità).

## Dove si cambiano le cose

| Cosa | File |
| --- | --- |
| Mercati, giorni, punti di sosta, **orari 7–13** | `src/data/markets.ts` (`MARKETS`, `MARKET_HOURS`) |
| Tappe speciali della **domenica** (e il loro orario) | `src/data/special-stops.ts` |
| **Chiusure** per festa | `src/data/closures.ts` |
| Capi, prezzi, taglie, foto (oggi di **esempio**) | `src/data/products.ts` |
| **Reparti** dello shop (il reparto si legge dal nome del capo) | `src/lib/reparti.ts` |
| **Dati aziendali** (ragione sociale, P.IVA, sede, email, PEC) | `src/data/azienda.ts` — finché sono tra `[parentesi]` il sito li evidenzia |
| Indirizzo del sito, **ID Microsoft Clarity** | `src/data/site.ts` |
| Testi di Chi siamo, Contatti/FAQ, Privacy, Cookie | `src/app/chi-siamo`, `src/app/contatti`, `src/app/legal/*` |
| Foto "Vanni e Gianfranco" in Chi siamo | copia il file in `public/foto/` chiamandolo `banco.jpg` (o `.png`, `.webp`) |

## Tessera delle toppe

Un acquisto = una toppa ricamata del paese; a tessera piena c'è un omaggio. Niente registrazione: la tessera è un codice (`MSS-K7P4QX`).

| Pagina | Per chi | Cosa fa |
| --- | --- | --- |
| `/banco/` | telefono del banco (login del pannello) | un pulsante: crea un QR che vale una volta e per 2 minuti, poi dice com'è andata e se c'è un omaggio da dare |
| `/tessera/` | chi compra | si apre dal QR, cuce la toppa, si riapre con il link o con il codice |
| `/admin/` → Tessere | Vanni | elenco, toppe per paese, annullare una toppa, quante toppe servono e che omaggio |

- **Prima volta**: su Supabase va eseguito `supabase/tessera.sql` (SQL Editor → New query → Run). Le regole contro i furbi stanno lì, non nel telefono di chi compra.
- **Provarla senza toccare l'archivio**: `/banco/?prova` e `/tessera/?prova` nello stesso browser.
- **Sul telefono del banco**: apri `/banco/`, entra una volta e aggiungi la pagina alla schermata Home. L'email va aggiunta alla tabella `admins`.
- **Disegni delle toppe**: `src/lib/tessera/toppe.ts` (tracciati SVG); `ricamo.ts` li trasforma in punti di filo. Nelle tappe speciali fuori dai sei paesi si usa il furgone.
- Le pagine sono `noindex` e non sono nel menu; statistiche e banner cookie lì non partono.

## Cookie e statistiche

Solo **Microsoft Clarity**, caricato **dopo il consenso** dal banner (Accetta e Rifiuta alla pari). Senza consenso non parte nessuna richiesta.
La scelta si cambia da *Cookie* nel footer. Se in `src/data/site.ts` svuoti `CLARITY_ID`, il banner sparisce e non si carica nulla.

## Furgone 3D

Sprinter con la livrea Mastrosimini e ruote che girano, in `public/models/van.glb`. Si rigenera con gli script in `blender/`
(istruzioni in `blender/README.md`). Modello di partenza: "Mercedes-Benz Sprinter" di Savelliy 07, CC BY 4.0 (vedi `CREDITS.md`).

Per la velocità, in home si vede subito un'immagine del furgone (`public/brand/poster-mobile.webp` e `poster-desktop.webp`) e il 3D parte
circa 3 secondi dopo il caricamento (o al primo tocco/scorrimento). Senza 3D (browser vecchio, "riduci movimento", telefono lento) o se il
modello non arriva, resta l'immagine. **Se cambi il modello o la livrea, rigenera le immagini**: avvia il sito (`npm run dev -- -p 3400`) e
lancia `node scripts/genera-poster.mjs http://localhost:3400`.

## Per gli agenti (AI)

- `llms.txt` (indice del sito in Markdown) e `catalogo.json` (capi con prezzo, taglie, disponibilità) si generano a ogni pubblicazione
  da `src/app/llms.txt/route.ts` e `src/app/catalogo.json/route.ts`.
- Strumenti WebMCP (`src/lib/agent-tools.ts`, registrati da `src/components/WebMcp.tsx`): `get_todays_market`, `get_weekly_markets`,
  `search_products`, `get_how_to_buy`. Sono di sola lettura e funzionano nei browser che supportano WebMCP (in Chrome: `chrome://flags/#enable-webmcp-testing`).
- Lighthouse (categoria "Agentic Browsing") cerca `llms.txt` **alla radice del dominio**: con il dominio proprio (mastrosiminishop.it) è alla radice e viene trovato da solo.

## Pubblicare

Il sito è statico su **GitHub Pages**:

```bash
git push                              # salva il codice
bash scripts/deploy-pages.sh          # costruisce e pubblica sul ramo gh-pages
```

Con un dominio proprio (es. da Aruba) conviene spostare l'hosting su **Vercel** (gratis): vedi la sezione sotto.

## Sito e pannello admin (da fare)

Per inserire i capi da soli (foto, taglia, prezzo → annuncio e SEO generati) serve un archivio dati e un login: non si può fare su GitHub Pages.
Piano: **Vercel** (sito) + **Supabase** (database, foto, login). Il sito oggi legge `src/data/products.ts`; la forma di `Product` è già pensata per migrare.

## Controlli fatti

Lighthouse mobile (misurato in locale): Accessibilità 100, Best practices 100, SEO 100. La velocità dipende dal 3D: su un telefono vero va verificata
con [PageSpeed Insights](https://pagespeed.web.dev/) una volta pubblicato su dominio.
