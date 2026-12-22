// Avvisa Bing e gli altri motori che usano IndexNow (indexnow.org) quando il sito viene pubblicato.
// La chiave non è un segreto: è il nome del file in public/ che dimostra che il sito è nostro.
const SITO = "https://mastrosiminishop.it";
const CHIAVE = "4238583ffefd7c9d446da40f4360a21b";
const GIORNI = 2;

const sitemap = await fetch(`${SITO}/sitemap.xml`, { cache: "no-store" });
if (!sitemap.ok) throw new Error(`sitemap non leggibile (HTTP ${sitemap.status})`);
const xml = await sitemap.text();
// Le schede dei capi hanno la data di modifica: si segnalano solo quelle recenti.
// Le altre pagine non ce l'hanno: tutte quando cambia il codice (push), solo home e shop quando cambia un capo dal pannello.
const tutte = process.env.GITHUB_EVENT_NAME === "push";
const sempre = [`${SITO}/`, `${SITO}/shop/`];
const urlList = [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)]
  .map(([, u]) => ({ loc: u.match(/<loc>(.*?)<\/loc>/)?.[1], mod: u.match(/<lastmod>(.*?)<\/lastmod>/)?.[1] }))
  .filter((u) => u.loc && (u.mod ? Date.now() - Date.parse(u.mod) < GIORNI * 864e5 : tutte || sempre.includes(u.loc)))
  .map((u) => u.loc);

const r = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify({ host: new URL(SITO).host, key: CHIAVE, urlList }),
});
console.log(`IndexNow: ${urlList.length} pagine segnalate, risposta ${r.status}`);
if (!r.ok) process.exit(1);
