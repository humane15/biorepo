/**
 * Penempatan otomatis tabung ke well kosong. Fungsi murni.
 *
 * Aturan (prompt Tahap 2):
 * - Tabung ditempatkan di rak milik penyakitnya.
 * - Cari well kosong pertama, urut shelf → rak → slot → box → well.
 * - Tabung dari sampel yang sama diletakkan berdampingan (well berurutan di box yang sama).
 */
import { formatKodeLokasi, STRUKTUR } from "@/lib/lokasi";
import type { RakPenyakit } from "@/lib/rak";
import type { Box } from "@/types/database";

export type BoxPenempatan = Pick<Box, "id" | "freezer" | "shelf" | "rak" | "slot" | "no_box">;

/** Well yang sudah terisi per box_id. */
export type PetaTerisi = Map<number, Set<number>>;

export type Permintaan = {
  /** Penanda unik sampel (misalnya nomor sampel). */
  kunci: string;
  penyakit_kode: string;
  jumlahTabung: number;
};

export type Posisi = { box_id: number; well: number; kode_lokasi: string };

export type HasilPenempatan = {
  /** kunci → posisi tabung, urut sesuai urutan tabung sampel. */
  posisi: Map<string, Posisi[]>;
  /** kunci sampel yang tidak mendapat tempat karena raknya penuh atau belum ada. */
  gagal: string[];
};

/** Mengubah keluaran fungsi peta_terisi() ({"12": [1,2,3]}) menjadi PetaTerisi. */
export function petaDariJson(json: unknown): PetaTerisi {
  const peta: PetaTerisi = new Map();
  if (!json || typeof json !== "object") return peta;
  for (const [boxId, wells] of Object.entries(json as Record<string, unknown>)) {
    if (!Array.isArray(wells)) continue;
    peta.set(Number(boxId), new Set(wells.map(Number)));
  }
  return peta;
}

export function urutkanBox<T extends BoxPenempatan>(boxes: T[]): T[] {
  return [...boxes].sort(
    (a, b) => a.shelf - b.shelf || a.rak - b.rak || a.slot - b.slot || a.no_box - b.no_box,
  );
}

/** Well awal dari blok `jumlah` well kosong berurutan pertama, atau null. */
function cariBlokKosong(terisi: Set<number> | undefined, jumlah: number): number | null {
  let panjang = 0;
  for (let w = 1; w <= STRUKTUR.well; w++) {
    if (terisi?.has(w)) {
      panjang = 0;
      continue;
    }
    panjang++;
    if (panjang === jumlah) return w - jumlah + 1;
  }
  return null;
}

export function tempatkan(
  permintaan: Permintaan[],
  boxes: BoxPenempatan[],
  rak: RakPenyakit[],
  terisiAwal: PetaTerisi,
): HasilPenempatan {
  // Salinan supaya data pemanggil tidak berubah.
  const terisi: PetaTerisi = new Map(
    [...terisiAwal].map(([id, wells]) => [id, new Set(wells)]),
  );
  const pemilik = new Map(rak.map((r) => [`${r.shelf}-${r.rak}`, r.penyakit_kode]));
  const boxPerPenyakit = new Map<string, BoxPenempatan[]>();
  for (const b of urutkanBox(boxes)) {
    const kode = pemilik.get(`${b.shelf}-${b.rak}`);
    if (!kode) continue;
    const daftar = boxPerPenyakit.get(kode) ?? [];
    daftar.push(b);
    boxPerPenyakit.set(kode, daftar);
  }

  const posisi = new Map<string, Posisi[]>();
  const gagal: string[] = [];

  for (const p of permintaan) {
    if (p.jumlahTabung < 1 || p.jumlahTabung > STRUKTUR.well) {
      gagal.push(p.kunci);
      continue;
    }

    let ditempatkan = false;
    for (const box of boxPerPenyakit.get(p.penyakit_kode) ?? []) {
      const awal = cariBlokKosong(terisi.get(box.id), p.jumlahTabung);
      if (awal === null) continue;

      const wells = terisi.get(box.id) ?? new Set<number>();
      terisi.set(box.id, wells);
      const hasil: Posisi[] = [];
      for (let i = 0; i < p.jumlahTabung; i++) {
        const well = awal + i;
        wells.add(well);
        hasil.push({
          box_id: box.id,
          well,
          kode_lokasi: formatKodeLokasi({ ...box, well }),
        });
      }
      posisi.set(p.kunci, hasil);
      ditempatkan = true;
      break;
    }
    if (!ditempatkan) gagal.push(p.kunci);
  }

  return { posisi, gagal };
}
