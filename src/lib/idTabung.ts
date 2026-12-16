import type { JenisTabung } from "@/types/database";

export const URUTAN_JENIS: JenisTabung[] = ["DNA_RNA", "RAW", "ALIQUOT", "SLIDE"];

export const LABEL_JENIS: Record<JenisTabung, string> = {
  DNA_RNA: "DNA/RNA",
  RAW: "Sampel asli (RAW)",
  ALIQUOT: "Aliquot",
  SLIDE: "Slide",
};

/** Nama satu tabung. Urutan disebut bila sampel punya lebih dari satu tabung berjenis sama. */
export function labelTabung({ jenis, urutan }: { jenis: JenisTabung; urutan: number }): string {
  return urutan > 1 ? `${LABEL_JENIS[jenis]} ${urutan}` : LABEL_JENIS[jenis];
}

/**
 * Bentuk baku nomor sampel: huruf besar, tanpa spasi, tanpa ".0" dari Excel. HARUS sama dengan
 * periksa_isian_manual di migrasi 11. Scan barcode selalu huruf besar dan daftar kode dipisah
 * oleh spasi, jadi nomor dengan bentuk lain tidak akan ditemukan.
 */
export const rapikanNomor = (teks: string) => teks.replace(/\s+/g, "").toUpperCase().replace(/^(\d+)\.0+$/, "$1");

export type IdTabung = { tahun: number; no_sampel: string; jenis: JenisTabung; urutan: number };

/**
 * ID tabung yang tetap walau tabung dipindah: TAHUN-NOMOR-JENIS, contoh 2026-1116-RAW.
 * Tabung kedua dan seterusnya dengan jenis sama diberi akhiran: 2026-1116-ALIQUOT-2.
 * Dipakai sebagai isi barcode di label.
 */
export function formatIdTabung({ tahun, no_sampel, jenis, urutan }: IdTabung): string {
  return `${tahun}-${no_sampel}-${jenis}${urutan > 1 ? `-${urutan}` : ""}`;
}

/** Kebalikan formatIdTabung. Menerima huruf kecil dan spasi dari barcode scanner. */
export function parseIdTabung(teks: string): IdTabung | null {
  const m = /^(\d{4})-(.+)-(DNA_RNA|RAW|ALIQUOT|SLIDE)(?:-([2-9]|[1-9]\d+))?$/.exec(
    teks.trim().toUpperCase(),
  );
  if (!m || !m[2].trim()) return null;
  return { tahun: Number(m[1]), no_sampel: m[2], jenis: m[3] as JenisTabung, urutan: Number(m[4] ?? 1) };
}
