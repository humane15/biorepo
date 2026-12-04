import { createBrowserClient } from "@supabase/ssr";
import { supabaseEnvWajib } from "@/env";
import type { Database } from "@/types/database";

/** Klien Supabase untuk Client Component (berjalan di browser). */
export function createClient() {
  const { url, key } = supabaseEnvWajib();
  return createBrowserClient<Database>(url, key);
}
