import type { IsiRak, RakPenyakit } from "@/lib/rak";
import { petaDariJson, type BoxPenempatan, type PetaTerisi } from "@/lib/penempatan";
import { createClient } from "@/lib/supabase/client";
import type { VTabung } from "@/types/database";

export const PER_HALAMAN = 50;

export type PenyakitRak = { kode: string; nama: string; wajib_shelf_bawah: boolean };
export type TabungPindah = Pick<
  VTabung,
  "id" | "sampel_id" | "no_sampel" | "tahun" | "penyakit" | "penyakit_kode" | "jenis" | "urutan" | "status" | "kode_lokasi"
>;

export type DataRak = {
  isi: IsiRak[];
  rak: RakPenyakit[];
  penyakit: PenyakitRak[];
  boxes: BoxPenempatan[];
  terisi: PetaTerisi;
  /** Satu halaman tabung yang perlu dipindah. */
  pindah: TabungPindah[];
  totalPindah: number;
  halaman: number;
};

/** Melempar error Supabase bila gagal. */
export async function muatRak(halaman: number): Promise<DataRak> {
  const supabase = createClient();
  const awal = (halaman - 1) * PER_HALAMAN;
  const [isi, penyakit, boxes, terisi, pindah] = await Promise.all([
    supabase.rpc("isi_rak"),
    supabase.from("penyakit").select("kode, nama, wajib_shelf_bawah").order("nama"),
    supabase.from("box").select("id, freezer, shelf, rak, slot, no_box"),
    supabase.rpc("peta_terisi"),
    supabase
      .from("v_tabung")
      .select("id, sampel_id, no_sampel, tahun, penyakit, penyakit_kode, jenis, urutan, status, kode_lokasi", {
        count: "exact",
      })
      .eq("perlu_pindah", true)
      .order("kode_lokasi")
      .order("id")
      .range(awal, awal + PER_HALAMAN - 1),
  ]);
  // Daftar sudah memendek sejak halaman ini dibuka (misalnya dipindah pengguna lain).
  if (halaman > 1 && (pindah.error?.code === "PGRST103" || pindah.data?.length === 0)) return muatRak(1);
  const gagal = [isi, penyakit, boxes, terisi, pindah].find((r) => r.error);
  if (gagal?.error) throw gagal.error;

  const daftarRak = (isi.data as unknown as IsiRak[] | null) ?? [];
  return {
    isi: daftarRak,
    rak: daftarRak.flatMap((r) =>
      r.penyakit_kode ? [{ shelf: r.shelf, rak: r.rak, penyakit_kode: r.penyakit_kode }] : [],
    ),
    penyakit: penyakit.data ?? [],
    boxes: boxes.data ?? [],
    terisi: petaDariJson(terisi.data),
    pindah: pindah.data ?? [],
    totalPindah: pindah.count ?? 0,
    halaman,
  };
}
