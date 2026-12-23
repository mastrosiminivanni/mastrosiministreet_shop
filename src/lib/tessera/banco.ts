import type { SupabaseClient } from "@supabase/supabase-js";
import type { StatoQr, StoreBanco, StorePannello, Tessera } from "./regole";

/** Errore leggibile al banco: la rete che manca è il caso normale, l'archivio non preparato è quello della prima volta. */
function errore(e: { message: string; code?: string }): Error {
  if (e.code === "PGRST202" || e.code === "PGRST205" || e.code === "42P01")
    return new Error("Manca un passaggio su Supabase: va eseguito lo script supabase/tessera.sql.");
  if (e.code === "42501") return new Error("Questo account non è abilitato.");
  if (/fetch|network|load failed/i.test(e.message))
    return new Error("Non c'è rete. Riprova tra un attimo.");
  return new Error(e.message);
}

export function storeBanco(sb: SupabaseClient): StoreBanco & StorePannello {
  async function chiama<T>(funzione: string, dati: object): Promise<T> {
    const { data, error } = await sb.rpc(funzione, dati);
    if (error) throw errore(error);
    return data as T;
  }
  return {
    nuovoQr: (paese) => chiama("banco_nuovo_qr", { p_paese: paese }),
    stato: (qr) => chiama<StatoQr>("banco_stato", { p_qr: qr }),
    consegna: (codice, paese) =>
      chiama<Tessera>("banco_consegna", { p_codice: codice, p_paese: paese }),
    annulla: (id) => chiama<void>("banco_annulla", { p_toppa: id }),
    async elenco() {
      const { data, error } = await sb
        .from("tessere")
        .select(
          "codice, creata, toppe!toppe_tessera_id_fkey(id, paese, creata, annullata, omaggio_id), omaggi!omaggi_tessera_id_fkey(paese, consegnato)",
        )
        .order("creata", { ascending: false })
        .limit(1000);
      if (error) throw errore(error);
      return data.map((t) => ({
        ...t,
        toppe: t.toppe
          .map(({ omaggio_id, ...p }) => ({ ...p, usata: omaggio_id !== null }))
          .sort((a, b) => a.creata.localeCompare(b.creata)),
      }));
    },
    async leggiRegole() {
      const { data, error } = await sb
        .from("settings")
        .select("key, value")
        .in("key", ["tessera_toppe", "tessera_omaggio"]);
      if (error) throw errore(error);
      const v = Object.fromEntries(data.map((r) => [r.key, r.value]));
      return { servono: Number(v.tessera_toppe) || 6, omaggio: v.tessera_omaggio ?? "un omaggio" };
    },
    async salvaRegole(r) {
      const { error } = await sb.from("settings").upsert([
        { key: "tessera_toppe", value: String(r.servono) },
        { key: "tessera_omaggio", value: r.omaggio },
      ]);
      if (error) throw errore(error);
    },
  };
}
