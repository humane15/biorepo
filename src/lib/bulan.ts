/** Nama bulan Indonesia dan triwulan. Kolom bulan di file instalasi berupa teks bebas. */

export const NAMA_BULAN = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
] as const;

export const SINGKATAN_BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

const VARIAN: Record<string, number> = {
  januari: 1, jan: 1,
  februari: 2, pebruari: 2, feb: 2, peb: 2,
  maret: 3, mar: 3,
  april: 4, apr: 4,
  mei: 5,
  juni: 6, jun: 6,
  juli: 7, jul: 7,
  agustus: 8, agu: 8, agt: 8, ags: 8, agus: 8,
  september: 9, sep: 9, sept: 9,
  oktober: 10, okt: 10, oct: 10,
  november: 11, nopember: 11, nov: 11, nop: 11,
  desember: 12, des: 12, dec: 12,
};

/** Nomor bulan 1–12 dari teks seperti "April", "apr", "Nopember"; null bila tidak dikenali. */
export function nomorBulan(teks: string | null | undefined): number | null {
  if (!teks) return null;
  const k = teks.trim().toLowerCase().replace(/[.\s]+$/, "");
  return VARIAN[k] ?? null;
}

export type Triwulan = 1 | 2 | 3 | 4;

export const LABEL_TRIWULAN: Record<Triwulan, string> = { 1: "I", 2: "II", 3: "III", 4: "IV" };

export function bulanTriwulan(tw: Triwulan): number[] {
  const awal = (tw - 1) * 3 + 1;
  return [awal, awal + 1, awal + 2];
}

export function triwulanDari(bulan: number): Triwulan {
  return (Math.floor((bulan - 1) / 3) + 1) as Triwulan;
}
