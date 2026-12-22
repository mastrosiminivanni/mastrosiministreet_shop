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

## Cookie e statistiche

Solo **Microsoft Clarity**, caricato **dopo il consenso** dal banner (Accetta e Rifiuta alla pari). Senza consenso non parte nessuna richiesta.
La scelta si cambia da *Cookie* nel footer. Se in `src/data/site.ts` svuoti `CLARITY_ID`, il banner sparisce e non si carica nulla.

## Furgone 3D

Sprinter con la livrea Mastrosimini e ruote che girano, in `public/models/van.glb`. Si rigenera con gli script in `blender/`
(istruzioni in `blender/README.md`). Modello di partenza: "Mercedes-Benz Sprinter" di Savelliy 07, CC BY 4.0 (vedi `CREDITS.md`).

### La prima schermata

Scorrendo la home il furgone si gira, la portiera laterale si apre e i capi veri escono uno alla volta; toccandone uno si apre la sua scheda.

| Cosa | File |
| --- | --- |
| Tempi e posizioni (quando si apre la portiera, dove si fermano i capi, camera) | `src/components/3d/regia.ts` (con i test in `regia.test.ts`) |
| Quali capi escono (uno per reparto, i più nuovi) | `src/lib/vetrina.ts` |
| Testi, scorrimento, cartellini con nome e prezzo | `src/components/sections/Hero.tsx`, `Palco.tsx` |
| Scena: furgone, interno, lampadine, capi | `src/components/3d/HeroScene.tsx`, `InternoFurgone.tsx`, `Lampadine.tsx`, `CapoInVolo.tsx` |

Si vede subito un'immagine del furgone (`public/brand/poster-*.webp`) e il 3D parte circa 3 secondi dopo il caricamento (o al primo
tocco/scorrimento). Senza 3D (browser vecchio, "riduci movimento", telefono lento), se il modello non arriva o se i capi scontornati sono
meno di 3, resta l'immagine e la pagina è alta il normale. **Se cambi il modello, la livrea o la posizione di partenza, rigenera le
immagini**: avvia il sito (`npm run dev -- -p 3400`) e lancia `node scripts/genera-poster.mjs http://localhost:3400`.

### I capi scontornati

`scripts/ritagli/ritaglia.py` toglie lo sfondo alla prima foto di ogni capo e salva il risultato in `public/ritagli/`. Gira da solo a ogni
pubblicazione (`.github/workflows/pages.yml`) e lavora solo sui capi nuovi; i ritagli dubbi (maniche fuori dalla foto, contorno incerto) si
scartano da soli e quel capo non esce dal furgone, ma nello shop c'è come sempre. **Per scartarne uno a mano**: in
`public/ritagli/indice.json` metti `"no": "motivo"` al posto delle misure e cancella il file `.webp`.
La foto viene meglio con il capo intero dentro l'inquadratura e un po' di spazio attorno.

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
