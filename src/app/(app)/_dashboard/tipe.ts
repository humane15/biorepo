import type { BarisPerBulan } from "@/lib/dashboard";

export type StatPenyakit = {
  kode: string;
  nama: string;
  shelf: number;
  menunggu: number;
  tersimpan: number;
  dipinjam: number;
  data_lama: number;
};

export type StatistikDashboard = {
  per_penyakit: StatPenyakit[];
  per_bulan: BarisPerBulan[];
  tahun_tersedia: number[];
};

/** Urutan dan warna segmen; sama dengan warna status di peta (divalidasi, lihat globals.css). */
export const SEGMEN = [
  { kunci: "tersimpan", label: "Tersimpan", warna: "bg-st-tersimpan" },
  { kunci: "data_lama", label: "Data lama", warna: "bg-st-lama" },
  { kunci: "menunggu", label: "Menunggu", warna: "bg-st-menunggu" },
  { kunci: "dipinjam", label: "Dipinjam", warna: "bg-st-dipinjam" },
] as const;
