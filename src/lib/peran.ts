/**
 * Aturan peran untuk UI. Database (migrasi 8) yang benar-benar menegakkan aturan ini;
 * UI hanya menyembunyikan yang tidak boleh dipakai supaya tidak membingungkan.
 */
import type { Peran } from "@/types/database";

export const bolehImport = (p: Peran) => p === "admin" || p === "petugas";
export const bolehMutasi = (p: Peran) => p === "admin" || p === "petugas";
export const bolehKelolaPengguna = (p: Peran) => p === "admin";
export const bolehAturRak = (p: Peran) => p === "admin";

export const PENJELASAN_PERAN: Record<Peran, string> = {
  admin: "Semua akses, termasuk musnahkan, kosongkan well lama, atur rak, dan kelola pengguna.",
  petugas: "Import dan input sampel, serta semua mutasi kecuali musnahkan.",
  viewer: "Hanya melihat dashboard, peta, audit trail, dan laporan.",
};

/** Pesan untuk error izin dari database (RLS / hak akses). */
export function pesanIzin(pesan: string | undefined): string | null {
  if (/row-level security|permission denied/i.test(pesan ?? "")) {
    return "Akun Anda tidak punya izin untuk tindakan ini. Hubungi admin bila perlu akses.";
  }
  return null;
}
