import { wellLamaDariJson, type Konteks } from "@/lib/inputManual";
import { petaDariJson } from "@/lib/penempatan";
import { ambilRak } from "@/lib/rak";
import { createClient } from "@/lib/supabase/client";

export type PilihanPenyakit = { kode: string; nama: string };

/** Keadaan freezer terbaru untuk memeriksa dan menyarankan posisi. Melempar error bila gagal. */
export async function muatKonteks(): Promise<{ konteks: Konteks; penyakit: PilihanPenyakit[] }> {
  const supabase = createClient();
  const [penyakit, boxes, terisi, lama, rak] = await Promise.all([
    supabase.from("penyakit").select("kode, nama").order("nama"),
    supabase.from("box").select("id, freezer, shelf, rak, slot, no_box"),
    supabase.rpc("peta_terisi"),
    supabase.rpc("peta_well_lama"),
    ambilRak(supabase),
  ]);
  const gagal = [penyakit, boxes, terisi, lama].find((r) => r.error);
  if (gagal?.error) throw gagal.error;
  return {
    penyakit: penyakit.data ?? [],
    konteks: {
      boxes: boxes.data ?? [],
      rak,
      terisi: petaDariJson(terisi.data),
      wellLama: wellLamaDariJson(lama.data),
      asal: null,
    },
  };
}

export const pesanDari = (e: unknown) =>
  typeof e === "object" && e && "message" in e ? String(e.message) : undefined;
