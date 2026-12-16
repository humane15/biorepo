/** Logika murni untuk Peta Freezer. */
import { STRUKTUR, type Lokasi } from "@/lib/lokasi";
import type { StatusTabung, VTabung } from "@/types/database";

export const BATAS_BEKU_CAIR = 3;

export function perluPeringatan(bekuCair: number): boolean {
  return bekuCair >= BATAS_BEKU_CAIR;
}

export const STATUS_DI_FREEZER: StatusTabung[] = ["MENUNGGU", "TERSIMPAN", "DIPINJAM"];

export type KeadaanWell = "kosong" | "menunggu" | "tersimpan" | "dipinjam" | "lama";

export type TabungDiWell = Pick<
  VTabung,
  | "id"
  | "no_sampel"
  | "tahun"
  | "penyakit"
  | "jenis"
  | "urutan"
  | "status"
  | "beku_cair"
  | "hasil"
  | "subtipe"
  | "bulan_terima"
  | "kode_lokasi"
  | "well"
  | "penyakit_kode"
  | "perlu_pindah"
  | "sampel_id"
  | "sumber"
  | "dibuat_oleh"
  | "dibuat_pada"
>;

export type WellLamaDiWell = { id: number; well: number; kode_lama: string | null };

export type SelWell = {
  well: number;
  keadaan: KeadaanWell;
  tabung?: TabungDiWell;
  wellLama?: WellLamaDiWell;
};

const KEADAAN_STATUS: Partial<Record<StatusTabung, KeadaanWell>> = {
  MENUNGGU: "menunggu",
  TERSIMPAN: "tersimpan",
  DIPINJAM: "dipinjam",
};

/** Menyusun 81 sel well dari tabung aktif dan well lama di satu box. */
export function susunIsiBox(tabung: TabungDiWell[], wellLama: WellLamaDiWell[]): SelWell[] {
  const sel: SelWell[] = Array.from({ length: STRUKTUR.well }, (_, i) => ({
    well: i + 1,
    keadaan: "kosong",
  }));
  for (const w of wellLama) {
    if (w.well >= 1 && w.well <= STRUKTUR.well) {
      sel[w.well - 1] = { well: w.well, keadaan: "lama", wellLama: w };
    }
  }
  for (const t of tabung) {
    const keadaan = KEADAAN_STATUS[t.status];
    if (!keadaan || !t.well || t.well < 1 || t.well > STRUKTUR.well) continue;
    sel[t.well - 1] = { well: t.well, keadaan, tabung: t };
  }
  return sel;
}

export type PilihanPeta = { shelf: number; rak: number; slot: number; box: number; well: number | null };

function angkaDalam(v: string | null, maks: number, awal: number): number {
  const n = Number(v);
  return Number.isInteger(n) && n >= 1 && n <= maks ? n : awal;
}

/** Membaca pilihan peta dari URL (?shelf=1&rak=1&slot=1&box=3&well=5), dengan nilai aman. */
export function bacaPilihan(params: { get(nama: string): string | null }): PilihanPeta {
  const well = Number(params.get("well"));
  return {
    shelf: angkaDalam(params.get("shelf"), STRUKTUR.shelf, 1),
    rak: angkaDalam(params.get("rak"), STRUKTUR.rak, 1),
    slot: angkaDalam(params.get("slot"), STRUKTUR.slot, 1),
    box: angkaDalam(params.get("box"), STRUKTUR.box, 1),
    well: Number.isInteger(well) && well >= 1 && well <= STRUKTUR.well ? well : null,
  };
}

export function urlPeta(p: Omit<PilihanPeta, "well"> & { well?: number | null }): string {
  const q = new URLSearchParams({
    shelf: String(p.shelf),
    rak: String(p.rak),
    slot: String(p.slot),
    box: String(p.box),
  });
  if (p.well) q.set("well", String(p.well));
  return `/peta?${q}`;
}

export function urlDariLokasi(l: Lokasi): string {
  return urlPeta({ shelf: l.shelf, rak: l.rak, slot: l.slot, box: l.no_box, well: l.well });
}
