import type { RakPenyakit } from "@/lib/rak";
import type { Peran } from "@/types/database";

export type NamaPenyakit = { kode: string; nama: string };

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
  penyakit: NamaPenyakit[];
  rak: RakPenyakit[];
  boxes: BoxPeta[];
  peran: Peran;
  /** Id pengguna yang login. */
  idSaya: string;
};

export const kunciBox = (shelf: number, rak: number, slot: number, box: number) =>
  `${shelf}-${rak}-${slot}-${box}`;
