import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { supabaseEnvWajib } from "@/env";
import type { Database } from "@/types/database";

/**
 * Klien Supabase untuk Server Component, Server Action, dan Route Handler.
 * Buat baru di setiap request, jangan disimpan di variabel global.
 */
export async function createClient() {
  // cookies() dibaca lebih dulu supaya Next.js tahu bagian ini dinamis (tidak di-prerender).
  const cookieStore = await cookies();
  const { url, key } = supabaseEnvWajib();

  return createServerClient<Database>(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // Dipanggil dari Server Component: cookie tidak bisa ditulis di sana.
          // Aman diabaikan karena proxy (src/proxy.ts) sudah menyegarkan sesi.
        }
      },
    },
  });
}
