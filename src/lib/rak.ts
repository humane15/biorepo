/** Rak milik tiap penyakit. Satu rak hanya untuk satu penyakit; satu penyakit boleh punya banyak rak. */
import type { SupabaseClient } from "@supabase/supabase-js";
import { STRUKTUR } from "@/lib/lokasi";
import { tempatkan, type BoxPenempatan, type PetaTerisi, type Posisi } from "@/lib/penempatan";
import type { Database } from "@/types/database";

export type PosisiRak = { shelf: number; rak: number };
export type RakPenyakit = PosisiRak & { penyakit_kode: string };

/** Melempar error Supabase bila gagal. */
export async function ambilRak(supabase: SupabaseClient<Database>): Promise<RakPenyakit[]> {
  const { data, error } = await supabase.from("rak_penyakit").select("shelf, rak, penyakit(kode)");
  if (error) throw error;
  return data.map((r) => ({ shelf: r.shelf, rak: r.rak, penyakit_kode: r.penyakit.kode }));
}

const urut = (a: PosisiRak, b: PosisiRak) => a.shelf - b.shelf || a.rak - b.rak;

export function rakMilik(rak: RakPenyakit[], kode: string): RakPenyakit[] {
  return rak.filter((r) => r.penyakit_kode === kode).sort(urut);
}

/** [1, 2, 4] → "1-2, 4" */
function rentang(angka: number[]): string {
  const bagian: [number, number][] = [];
  for (const n of angka) {
    const akhir = bagian.at(-1);
    if (akhir && akhir[1] === n - 1) akhir[1] = n;
    else bagian.push([n, n]);
  }
  return bagian.map(([a, b]) => (a === b ? `${a}` : `${a}-${b}`)).join(", ");
}

/** "Shelf 3, Shelf 5 Rak 4". Nomor rak tidak disebut bila seluruh shelf dipakai. */
export function labelRak(rak: PosisiRak[]): string {
  const perShelf = new Map<number, number[]>();
  for (const r of [...rak].sort(urut)) perShelf.set(r.shelf, [...(perShelf.get(r.shelf) ?? []), r.rak]);
  if (perShelf.size === 0) return "Belum ada rak";
  return [...perShelf]
    .map(([shelf, daftar]) =>
      daftar.length === STRUKTUR.rak ? `Shelf ${shelf}` : `Shelf ${shelf} Rak ${rentang(daftar)}`,
    )
    .join(", ");
}

/** Satu rak dari fungsi isi_rak(). */
export type IsiRak = PosisiRak & {
  penyakit_kode: string | null;
  /** Jumlah well data lama yang belum dikosongkan. */
  data_lama: number;
  /** Jumlah tabung di rak ini, per kode penyakit. */
  per_penyakit: Record<string, number>;
};

/** Jumlah tabung yang akan salah tempat bila rak ini diberikan ke `kodeBaru` (null = dikosongkan). */
export function jumlahAkanPindah(isi: IsiRak, kodeBaru: string | null): number {
  return Object.entries(isi.per_penyakit).reduce((n, [kode, jumlah]) => (kode === kodeBaru ? n : n + jumlah), 0);
}

/**
 * Well tujuan untuk tabung yang salah rak; tabung tanpa tempat tidak ada di hasil.
 * @param lama saran yang sudah tampil. Dipertahankan selama well-nya masih kosong, supaya petunjuk
 * tidak berubah saat tabung sedang dipindahkan.
 */
export function saranPindah(
  tabung: { id: string; sampel_id: string; penyakit_kode: string }[],
  boxes: BoxPenempatan[],
  rak: RakPenyakit[],
  terisi: PetaTerisi,
  lama: Map<string, Posisi> = new Map(),
): Map<string, Posisi> {
  const hasil = new Map<string, Posisi>();
  const dipakai: PetaTerisi = new Map([...terisi].map(([id, w]) => [id, new Set(w)]));
  const boxPerId = new Map(boxes.map((b) => [b.id, b]));

  const perSampel = new Map<string, typeof tabung>();
  for (const t of tabung) {
    const p = lama.get(t.id);
    const box = p && boxPerId.get(p.box_id);
    const milik = box && rakMilik(rak, t.penyakit_kode).some((r) => r.shelf === box.shelf && r.rak === box.rak);
    if (p && milik && !dipakai.get(p.box_id)?.has(p.well)) {
      hasil.set(t.id, p);
      dipakai.set(p.box_id, (dipakai.get(p.box_id) ?? new Set()).add(p.well));
    } else {
      perSampel.set(t.sampel_id, [...(perSampel.get(t.sampel_id) ?? []), t]);
    }
  }

  const { posisi } = tempatkan(
    [...perSampel].map(([kunci, d]) => ({ kunci, penyakit_kode: d[0].penyakit_kode, jumlahTabung: d.length })),
    boxes,
    rak,
    dipakai,
  );
  for (const [kunci, daftar] of posisi) perSampel.get(kunci)!.forEach((t, i) => hasil.set(t.id, daftar[i]));
  return hasil;
}
