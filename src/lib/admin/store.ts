import { BUCKET_FOTO, supabaseConfigurato } from "@/lib/supabase";
import { getSupabase } from "@/lib/supabase-client";
import { VINTED_URL } from "@/data/markets";
import { slugDa } from "@/lib/seo-capo";
import { normalizzaVinted } from "@/lib/vinted";
import { aDataUrl } from "./image";
import type { AdminProduct, FotoPronta, ModificaCapo, NuovoCapo, Stato } from "./types";

/** Cosa sa fare il pannello: salvare, elencare, cambiare stato, cancellare. Due versioni: Supabase vera e "prova" nel browser. */
export interface AdminStore {
  modo: "supabase" | "prova";
  lista(): Promise<AdminProduct[]>;
  crea(
    capo: NuovoCapo,
    foto: FotoPronta[],
    avanzamento?: (fatte: number, totale: number) => void,
  ): Promise<AdminProduct>;
  cambiaStato(id: string, stato: Stato): Promise<void>;
  /** cambia i dati di un capo già salvato (anche se è in vendita), con foto tolte, aggiunte o riordinate */
  modifica(capo: AdminProduct, mod: ModificaCapo): Promise<void>;
  elimina(capo: AdminProduct): Promise<void>;
  /** link al profilo Vinted (impostazione del sito) */
  leggiVinted(): Promise<string>;
  salvaVinted(url: string): Promise<void>;
  /** indirizzo di una foto (grande o miniatura) */
  urlFoto(percorso: string, piccola?: boolean): string;
}

const NOMI_CATEGORIA: Record<string, string> = {
  camicia: "Camicia",
  felpa: "Felpa",
  pantaloni: "Pantaloni",
  jeans: "Jeans",
  maglia: "Maglia",
  cardigan: "Cardigan",
  altro: "Capo",
};

/** Titolo provvisorio finché il sistema non scrive quello vero. */
export function titoloProvvisorio(c: NuovoCapo) {
  if (c.title.trim()) return c.title.trim();
  const nome = (c.category && NOMI_CATEGORIA[c.category]) || "Capo nuovo";
  return c.sizes.length ? `${nome} taglia ${c.sizes.join("/")}` : nome;
}

/** Messaggio chiaro se l'archivio non ha ancora il campo del link Vinted. */
const erroreArchivio = (messaggio: string) =>
  /vinted_url/.test(messaggio)
    ? "Per salvare il link Vinted serve un passaggio una volta sola su Supabase: esegui lo script supabase/vinted-link.sql (te lo spiego io)."
    : messaggio;

const codice = () => Math.random().toString(36).slice(2, 7);
const conSuffissoPiccolo = (p: string) => p.replace(/(\.\w+)$/, "-s$1");

// ---------- modalità prova: tutto resta nel browser, niente viene pubblicato ----------
const CHIAVE_PROVA = "ms-admin-prova";
function leggiProva(): AdminProduct[] {
  try {
    return JSON.parse(localStorage.getItem(CHIAVE_PROVA) ?? "[]");
  } catch {
    return [];
  }
}
function scriviProva(l: AdminProduct[]) {
  try {
    localStorage.setItem(CHIAVE_PROVA, JSON.stringify(l));
  } catch {
    throw new Error("Spazio del browser pieno: elimina qualche capo di prova.");
  }
}

const storeProva: AdminStore = {
  modo: "prova",
  async lista() {
    return leggiProva();
  },
  async crea(capo, foto, avanzamento) {
    normalizzaVinted(capo.vintedUrl);
    const images: string[] = [];
    for (let i = 0; i < foto.length; i++) {
      images.push(await aDataUrl(foto[i].thumb)); // in prova bastano le miniature
      avanzamento?.(i + 1, foto.length);
    }
    const id = crypto.randomUUID();
    const nuovo: AdminProduct = {
      id,
      slug: `${slugDa(titoloProvvisorio(capo))}-${codice()}`,
      title: titoloProvvisorio(capo),
      description: null,
      category: capo.category,
      price: capo.price,
      sizes: capo.sizes,
      images,
      stock: capo.stock,
      vinted_url: normalizzaVinted(capo.vintedUrl),
      status: "draft",
      created_at: new Date().toISOString(),
    };
    scriviProva([nuovo, ...leggiProva()]);
    return nuovo;
  },
  async cambiaStato(id, stato) {
    scriviProva(leggiProva().map((p) => (p.id === id ? { ...p, status: stato } : p)));
  },
  async modifica(capo, mod) {
    normalizzaVinted(mod.vintedUrl);
    const images: string[] = [];
    for (const v of mod.foto) images.push(v.tipo === "esistente" ? v.percorso : await aDataUrl(v.foto.thumb));
    const { foto: _foto, ...dati } = mod;
    void _foto;
    const slug = mod.title !== capo.title ? `${slugDa(mod.title)}-${codice()}` : capo.slug;
    const { vintedUrl, ...resto } = dati;
    scriviProva(
      leggiProva().map((p) =>
        p.id === capo.id ? { ...p, ...resto, vinted_url: normalizzaVinted(vintedUrl), slug, images } : p,
      ),
    );
  },
  async elimina(capo) {
    scriviProva(leggiProva().filter((p) => p.id !== capo.id));
  },
  async leggiVinted() {
    try {
      return localStorage.getItem("ms-admin-prova-vinted") ?? VINTED_URL;
    } catch {
      return VINTED_URL;
    }
  },
  async salvaVinted(url) {
    localStorage.setItem("ms-admin-prova-vinted", url);
  },
  urlFoto: (percorso) => percorso,
};

// ---------- Supabase vera ----------
function storeSupabase(): AdminStore {
  const sb = getSupabase()!;
  return {
    modo: "supabase",
    async lista() {
      const { data, error } = await sb
        .from("products")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw new Error(error.message);
      return (data ?? []) as AdminProduct[];
    },
    async crea(capo, foto, avanzamento) {
      const vinted = normalizzaVinted(capo.vintedUrl); // se il link è sbagliato ci si ferma prima di caricare le foto
      const id = crypto.randomUUID();
      const percorsi: string[] = [];
      for (let i = 0; i < foto.length; i++) {
        const base = `${id}/${i + 1}.${foto[i].ext}`;
        const tipo = foto[i].ext === "webp" ? "image/webp" : "image/jpeg";
        for (const [path, blob] of [
          [base, foto[i].full],
          [conSuffissoPiccolo(base), foto[i].thumb],
        ] as const) {
          const { error } = await sb.storage
            .from(BUCKET_FOTO)
            .upload(path, blob, { contentType: tipo, cacheControl: "31536000" });
          if (error) throw new Error(`Caricamento foto: ${error.message}`);
        }
        percorsi.push(base);
        avanzamento?.(i + 1, foto.length);
      }
      const riga = {
        id,
        slug: `${slugDa(titoloProvvisorio(capo))}-${codice()}`,
        title: titoloProvvisorio(capo),
        category: capo.category,
        price: capo.price,
        sizes: capo.sizes,
        images: percorsi,
        stock: capo.stock,
        initial_stock: capo.stock,
        status: "draft" as const,
        // il campo si invia solo se c'è un link: così il pannello funziona anche prima dello script su Supabase
        ...(vinted && { vinted_url: vinted }),
      };
      const { data, error } = await sb.from("products").insert(riga).select().single();
      if (error) throw new Error(erroreArchivio(error.message));
      return data as AdminProduct;
    },
    async cambiaStato(id, stato) {
      const { error } = await sb.from("products").update({ status: stato }).eq("id", id);
      if (error) throw new Error(error.message);
    },
    async modifica(capo, mod) {
      const nuovoVinted = normalizzaVinted(mod.vintedUrl); // se il link è sbagliato ci si ferma prima di caricare le foto
      const images: string[] = [];
      for (const v of mod.foto) {
        if (v.tipo === "esistente") {
          images.push(v.percorso);
          continue;
        }
        const base = `${capo.id}/${codice()}${codice()}.${v.foto.ext}`;
        const tipo = v.foto.ext === "webp" ? "image/webp" : "image/jpeg";
        for (const [path, blob] of [
          [base, v.foto.full],
          [conSuffissoPiccolo(base), v.foto.thumb],
        ] as const) {
          const { error } = await sb.storage
            .from(BUCKET_FOTO)
            .upload(path, blob, { contentType: tipo, cacheControl: "31536000" });
          if (error) throw new Error(`Caricamento foto: ${error.message}`);
        }
        images.push(base);
      }
      const vecchioVinted = capo.vinted_url?.trim() || null;
      const { error } = await sb
        .from("products")
        .update({
          ...(nuovoVinted !== vecchioVinted && { vinted_url: nuovoVinted }),
          ...(mod.title !== capo.title && { slug: `${slugDa(mod.title)}-${codice()}` }),
          title: mod.title,
          description: mod.description,
          category: mod.category,
          price: mod.price,
          sizes: mod.sizes,
          stock: mod.stock,
          images,
        })
        .eq("id", capo.id);
      if (error) throw new Error(erroreArchivio(error.message));
      // solo dopo il salvataggio si cancellano le foto tolte
      const tolte = capo.images.filter((p) => !images.includes(p));
      const file = tolte.flatMap((p) => [p, conSuffissoPiccolo(p)]);
      if (file.length) await sb.storage.from(BUCKET_FOTO).remove(file);
    },
    async elimina(capo) {
      const file = capo.images.flatMap((p) => [p, conSuffissoPiccolo(p)]);
      if (file.length) await sb.storage.from(BUCKET_FOTO).remove(file);
      const { error } = await sb.from("products").delete().eq("id", capo.id);
      if (error) throw new Error(error.message);
    },
    async leggiVinted() {
      const { data, error } = await sb
        .from("settings")
        .select("value")
        .eq("key", "vinted_url")
        .maybeSingle();
      if (error) throw new Error(error.message);
      return data?.value ?? VINTED_URL;
    },
    async salvaVinted(url) {
      const { error } = await sb.from("settings").upsert({ key: "vinted_url", value: url });
      if (error) throw new Error(error.message);
    },
    urlFoto: (percorso, piccola) =>
      sb.storage.from(BUCKET_FOTO).getPublicUrl(piccola ? conSuffissoPiccolo(percorso) : percorso)
        .data.publicUrl,
  };
}

/** Lo store giusto: Supabase se è collegato, altrimenti la modalità prova. */
export function creaStore(forzaProva = false): AdminStore {
  return supabaseConfigurato && !forzaProva ? storeSupabase() : storeProva;
}
