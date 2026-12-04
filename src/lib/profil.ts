import type { Peran } from "@/types/database";

type InfoAkun = {
  email?: string | null;
  user_metadata?: Record<string, unknown> | null;
};

/** Nama awal untuk profil baru: dari metadata akun, kalau tidak ada dari email. */
export function namaAwal(akun: InfoAkun): string {
  const meta = akun.user_metadata ?? {};
  for (const kunci of ["nama", "full_name", "name"]) {
    const nilai = meta[kunci];
    if (typeof nilai === "string" && nilai.trim()) return nilai.trim();
  }
  const lokal = akun.email?.split("@")[0]?.trim();
  return lokal || "Pengguna";
}

export const LABEL_PERAN: Record<Peran, string> = {
  admin: "Admin",
  petugas: "Petugas",
  viewer: "Viewer",
};

export function inisial(nama: string): string {
  const kata = nama.trim().split(/\s+/).filter(Boolean);
  if (kata.length === 0) return "?";
  const huruf = kata.length === 1 ? kata[0].slice(0, 2) : kata[0][0] + kata[1][0];
  return huruf.toUpperCase();
}
