import type { BarisPerBulan } from "@/lib/dashboard";
import type { PosisiRak } from "@/lib/rak";

export type StatPenyakit = {
  kode: string;
  nama: string;
  rak: PosisiRak[];
  kapasitas: number;
  /** Well terisi di rak penyakit ini, termasuk data lama dan tabung penyakit lain yang belum dipindah. */
  terisi: number;
  menunggu: number;
  tersimpan: number;
  dipinjam: number;
};

export type StatistikDashboard = {
  per_penyakit: StatPenyakit[];
  perlu_pindah: number;
  per_bulan: BarisPerBulan[];
  tahun_tersedia: number[];
};

/** Urutan dan warna segmen; sama dengan warna status di peta (divalidasi, lihat globals.css). */
export const SEGMEN = [
  { kunci: "tersimpan", label: "Tersimpan", warna: "bg-st-tersimpan" },
  { kunci: "menunggu", label: "Menunggu", warna: "bg-st-menunggu" },
  { kunci: "dipinjam", label: "Dipinjam", warna: "bg-st-dipinjam" },
] as const;
