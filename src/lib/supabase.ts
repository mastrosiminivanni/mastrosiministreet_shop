/**
 * Collegamento a Supabase. URL e chiave "anon" sono pubbliche per progetto (sicure da mettere nel sito):
 * a proteggere i dati sono le regole di accesso in supabase/schema.sql.
 * Qui solo i dati di collegamento: il client completo (pesante) sta in supabase-client.ts e serve soltanto al pannello.
 */
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
// Supabase la chiama "publishable key" (le vecchie "anon key" funzionano uguale).
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
export const supabaseConfigurato = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

export const BUCKET_FOTO = "capi";
