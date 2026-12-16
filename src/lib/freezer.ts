/** Logika murni untuk gambar freezer: 5 shelf, 4 rak, 4 slot, 3 box. */
import { STRUKTUR } from "@/lib/lokasi";
import type { PetaTerisi } from "@/lib/penempatan";
import type { RakPenyakit } from "@/lib/rak";

export type PosisiBox = { shelf: number; rak: number; slot: number; box: number };

export const kunciBox = (shelf: number, rak: number, slot: number, box: number) => `${shelf}-${rak}-${slot}-${box}`;

/** Rak bersebelahan milik penyakit yang sama digabung, supaya namanya cukup ditulis sekali. */
export function kelompokRak(rak: RakPenyakit[], shelf: number): { kode: string | null; lebar: number }[] {
  const hasil: { kode: string | null; lebar: number }[] = [];
  for (let n = 1; n <= STRUKTUR.rak; n++) {
    const kode = rak.find((r) => r.shelf === shelf && r.rak === n)?.penyakit_kode ?? null;
    const akhir = hasil.at(-1);
    if (akhir && akhir.kode === kode) akhir.lebar++;
    else hasil.push({ kode, lebar: 1 });
  }
  return hasil;
}

/** Jumlah well terisi per box, dengan kunci dari kunciBox(). Box kosong tidak ada di hasil. */
export function isiPerBox(
  terisi: PetaTerisi,
  boxes: { id: number; shelf: number; rak: number; slot: number; no_box: number }[],
): Record<string, number> {
  const hasil: Record<string, number> = {};
  for (const b of boxes) {
    const n = terisi.get(b.id)?.size ?? 0;
    if (n > 0) hasil[kunciBox(b.shelf, b.rak, b.slot, b.no_box)] = n;
  }
  return hasil;
}

/** Box di sebelahnya menurut gambar (Shelf 5 di atas), atau null bila di tepi atau bukan tombol panah. */
export function geserBox(p: PosisiBox, tombol: string): PosisiBox | null {
  let kolom = (p.rak - 1) * STRUKTUR.slot + p.slot - 1;
  let baris = (STRUKTUR.shelf - p.shelf) * STRUKTUR.box + p.box - 1;
  if (tombol === "ArrowRight") kolom++;
  else if (tombol === "ArrowLeft") kolom--;
  else if (tombol === "ArrowDown") baris++;
  else if (tombol === "ArrowUp") baris--;
  else return null;
  if (kolom < 0 || kolom >= STRUKTUR.rak * STRUKTUR.slot || baris < 0 || baris >= STRUKTUR.shelf * STRUKTUR.box) return null;
  return {
    shelf: STRUKTUR.shelf - Math.floor(baris / STRUKTUR.box),
    rak: Math.floor(kolom / STRUKTUR.slot) + 1,
    slot: (kolom % STRUKTUR.slot) + 1,
    box: (baris % STRUKTUR.box) + 1,
  };
}
