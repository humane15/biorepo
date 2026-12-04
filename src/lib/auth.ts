import "server-only";
import { cache } from "react";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { supabaseEnv } from "@/env";
import { createClient } from "@/lib/supabase/server";
import { namaAwal } from "@/lib/profil";
import type { Peran } from "@/types/database";

export type Pengguna = {
  id: string;
  email: string | null;
  nama: string;
  peran: Peran;
};

/**
 * Data Access Layer: satu-satunya tempat membaca pengguna yang sedang login.
 * Mengalihkan ke /login kalau belum login, dan membuat baris profil
 * (peran petugas) saat login pertama. Hasilnya di-cache per request.
 */
export const ambilPengguna = cache(async (): Promise<Pengguna> => {
  await cookies();
  // io(): kode sesudahnya tidak ikut prerender, termasuk prerender untuk prefetch
  // (saat itu cookie sudah tersedia). Supabase memanggil Date.now() untuk memeriksa
  // masa berlaku token, dan itu hanya boleh terjadi saat request sungguhan.
  await io();
  // Konfigurasi belum diisi: halaman login yang menampilkan pesannya.
  if (!supabaseEnv().ok) redirect("/login");

  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (error || !claims?.sub) redirect("/login");

  const id = claims.sub;
  const email = claims.email ?? null;

  const cari = () =>
    supabase.from("profil").select("nama, peran").eq("id", id).maybeSingle();

  let { data: profil, error: gagalBaca } = await cari();
  if (gagalBaca) throw new Error(`Gagal memuat profil pengguna: ${gagalBaca.message}`);

  if (!profil) {
    // ON CONFLICT DO NOTHING: aman bila dua tab login bersamaan.
    const { error: gagalBuat } = await supabase
      .from("profil")
      .upsert(
        { id, nama: namaAwal({ email, user_metadata: claims.user_metadata }), peran: "petugas" },
        { onConflict: "id", ignoreDuplicates: true },
      );
    if (gagalBuat) throw new Error(`Gagal membuat profil pengguna: ${gagalBuat.message}`);

    ({ data: profil, error: gagalBaca } = await cari());
    if (gagalBaca || !profil) {
      throw new Error("Profil pengguna tidak dapat dibuat. Hubungi admin.");
    }
  }

  return { id, email, nama: profil.nama, peran: profil.peran };
});
