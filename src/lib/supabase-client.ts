import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { SUPABASE_ANON_KEY, SUPABASE_URL, supabaseConfigurato } from "@/lib/supabase";

/** Da importare solo nel pannello /admin: la libreria pesa circa 240 KB e le pagine pubbliche non la usano. */
let client: SupabaseClient | null = null;

/** Il client (uno solo), oppure null se Supabase non è ancora collegato. */
export function getSupabase(): SupabaseClient | null {
  if (!supabaseConfigurato) return null;
  client ??= createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: true, detectSessionInUrl: true },
  });
  return client;
}
