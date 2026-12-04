export type SupabaseEnv =
  | { ok: true; url: string; key: string }
  | { ok: false; pesan: string };

/**
 * Membaca konfigurasi Supabase dari .env.local.
 * Mengembalikan pesan yang jelas (bukan melempar error) supaya halaman tidak blank
 * ketika konfigurasi belum diisi.
 */
export function supabaseEnv(): SupabaseEnv {
  // Ditulis lengkap (bukan process.env[nama]) supaya Next.js bisa menyisipkannya ke kode browser.
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ?? "";

  if (!url || !key || url.includes("GANTI") || key.includes("GANTI")) {
    return {
      ok: false,
      pesan:
        "Konfigurasi Supabase belum diisi. Isi NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY di file .env.local, lalu jalankan ulang aplikasi.",
    };
  }
  if (!key.startsWith("sb_publishable_")) {
    return {
      ok: false,
      pesan:
        "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY harus berupa publishable key (diawali sb_publishable_), bukan anon key lama atau secret key.",
    };
  }
  return { ok: true, url, key };
}

export function supabaseEnvWajib(): { url: string; key: string } {
  const env = supabaseEnv();
  if (!env.ok) throw new Error(env.pesan);
  return env;
}
