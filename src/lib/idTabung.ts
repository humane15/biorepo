import type { JenisTabung } from "@/types/database";

export const URUTAN_JENIS: JenisTabung[] = ["DNA_RNA", "RAW", "SLIDE"];

export const LABEL_JENIS: Record<JenisTabung, string> = {
  DNA_RNA: "DNA/RNA",
  RAW: "Raw sampel",
  SLIDE: "Slide",
};

export type IdTabung = { tahun: number; no_sampel: string; jenis: JenisTabung };

/**
 * ID tabung yang tetap walau tabung dipindah: TAHUN-NOMOR-JENIS, contoh 2026-1116-RAW.
 * Dipakai sebagai isi barcode di label.
 */
export function formatIdTabung({ tahun, no_sampel, jenis }: IdTabung): string {
  return `${tahun}-${no_sampel}-${jenis}`;
}

/** Kebalikan formatIdTabung. Menerima huruf kecil dan spasi dari barcode scanner. */
export function parseIdTabung(teks: string): IdTabung | null {
  const m = /^(\d{4})-(.+)-(DNA_RNA|RAW|SLIDE)$/.exec(teks.trim().toUpperCase());
  if (!m || !m[2].trim()) return null;
  return { tahun: Number(m[1]), no_sampel: m[2], jenis: m[3] as JenisTabung };
}
