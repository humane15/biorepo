/** Rak milik tiap penyakit. Satu rak hanya untuk satu penyakit; satu penyakit boleh punya banyak rak. */
import type { SupabaseClient } from "@supabase/supabase-js";
import { STRUKTUR } from "@/lib/lokasi";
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
