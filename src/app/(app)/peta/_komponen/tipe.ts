import type { Peran } from "@/types/database";

export type PenyakitShelf = { kode: string; nama: string; shelf: number };

export type BoxPeta = {
  id: number;
  freezer: string;
  shelf: number;
  rak: number;
  slot: number;
  no_box: number;
};

export type Ringkasan = {
  tersimpan: number;
  menunggu: number;
  dipinjam: number;
  beku_cair_3: number;
  well_lama: number;
  terisi: number;
  kapasitas: number;
  per_shelf: Record<string, { terisi: number; kapasitas: number }>;
};

export type PropsPeta = {
  penyakit: PenyakitShelf[];
  boxes: BoxPeta[];
  peran: Peran;
};

export const kunciBox = (shelf: number, rak: number, slot: number, box: number) =>
  `${shelf}-${rak}-${slot}-${box}`;
