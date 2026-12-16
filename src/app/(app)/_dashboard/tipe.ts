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

/** Kolom status di tabel rincian. */
export const STATUS_TABUNG = [
  { kunci: "tersimpan", label: "Tersimpan" },
  { kunci: "menunggu", label: "Menunggu" },
  { kunci: "dipinjam", label: "Dipinjam" },
] as const;
