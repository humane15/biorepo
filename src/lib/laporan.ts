/**
 * Laporan Excel dengan format file kiriman instalasi:
 * satu sheet per penyakit, kolom sama, ditambah kode lokasi dan status per jenis tabung.
 * Kolom baru selalu ditambah di akhir, supaya rumus di file lama tidak bergeser.
 */
import { LABEL_STATUS } from "@/lib/aksi";
import { bulanTriwulan, LABEL_TRIWULAN, nomorBulan, type Triwulan } from "@/lib/bulan";
import type { JenisTabung, StatusTabung } from "@/types/database";

export type SampelLaporan = {
  no_sampel: string;
  tahun: number;
  bulan_terima: string | null;
  jenis_pemeriksaan: string | null;
  hasil: string | null;
  subtipe: string | null;
  penyakit_kode: string;
  created_at: string;
  tabung: { jenis: JenisTabung; kode_lokasi: string | null; status: StatusTabung }[];
};

/** Nama sheet sama dengan file instalasi. */
export const SHEET_PENYAKIT: Record<string, string> = {
  ILI: "ILI SARI",
  PER: "PERTUSIS",
  MAL: "MALARIA",
  HPV: "HPV",
  TB: "TB",
  DIF: "DIFTERI",
  FIL: "FILARIA",
  KUL: "KULTUR BAKTERI",
};
const URUTAN_SHEET = ["ILI", "PER", "MAL", "HPV", "TB", "DIF", "FIL", "KUL"];

export const HEADER_LAPORAN = [
  "NO",
  "PENERIMAAN SAMPEL",
  "NOMOR SAMPEL",
  "JENIS PEMERIKSAAN",
  "DNA/RNA",
  "SLIDE",
  "RAW SAMPEL",
  "HASIL",
  "HASIL",
  "KODE LOKASI DNA/RNA",
  "STATUS DNA/RNA",
  "KODE LOKASI RAW",
  "STATUS RAW",
  "KODE LOKASI SLIDE",
  "STATUS SLIDE",
  "KODE LOKASI ALIQUOT",
  "STATUS ALIQUOT",
  "JUMLAH ALIQUOT",
] as const;

export const LEBAR_KOLOM = [5, 18, 15, 19, 9, 7, 12, 28, 22, 20, 15, 18, 15, 19, 15, 24, 22, 15];

/** Sampel di triwulan tertentu (null = semua). Bulan yang tidak dikenali hanya ikut bila "semua". */
export function saringLaporan(sampel: SampelLaporan[], triwulan: Triwulan | null): SampelLaporan[] {
  if (!triwulan) return sampel;
  const bulan = bulanTriwulan(triwulan);
  return sampel.filter((s) => {
    const n = nomorBulan(s.bulan_terima);
    return n !== null && bulan.includes(n);
  });
}

/** Beberapa tabung berjenis sama digabung dalam satu sel, dengan urutan lokasi dan status yang sama. */
function sel(s: SampelLaporan, jenis: JenisTabung) {
  const daftar = s.tabung.filter((x) => x.jenis === jenis);
  return {
    jumlah: daftar.length || null,
    ada: daftar.length > 1 ? daftar.length : daftar.length === 1 ? "v" : null,
    lokasi: daftar.length > 1 ? daftar.map((t) => t.kode_lokasi ?? "-").join(", ") : (daftar[0]?.kode_lokasi ?? null),
    status: daftar.map((t) => LABEL_STATUS[t.status]).join(", ") || null,
  };
}

/** Isi satu sheet (header + baris) sebagai array 2D untuk SheetJS. */
export function barisSheet(sampel: SampelLaporan[]): (string | number | null)[][] {
  const baris: (string | number | null)[][] = [[...HEADER_LAPORAN]];
  sampel.forEach((s, i) => {
    const dna = sel(s, "DNA_RNA");
    const raw = sel(s, "RAW");
    const slide = sel(s, "SLIDE");
    const aliquot = sel(s, "ALIQUOT");
    const nomor = /^\d+$/.test(s.no_sampel) ? Number(s.no_sampel) : s.no_sampel;
    baris.push([
      i + 1,
      s.bulan_terima,
      nomor,
      s.jenis_pemeriksaan,
      dna.ada,
      slide.ada,
      raw.ada,
      s.hasil,
      s.subtipe,
      dna.lokasi,
      dna.status,
      raw.lokasi,
      raw.status,
      slide.lokasi,
      slide.status,
      aliquot.lokasi,
      aliquot.status,
      aliquot.jumlah,
    ]);
  });
  return baris;
}

export type SheetLaporan = { nama: string; kode: string; sampel: SampelLaporan[] };

/** Mengelompokkan sampel per penyakit dengan urutan sheet seperti file instalasi. */
export function kelompokSheet(sampel: SampelLaporan[]): SheetLaporan[] {
  // Penyakit yang tidak ada di URUTAN_SHEET diletakkan paling akhir.
  const posisi = (k: string) => (URUTAN_SHEET.includes(k) ? URUTAN_SHEET.indexOf(k) : URUTAN_SHEET.length);
  const kode = [...new Set(sampel.map((s) => s.penyakit_kode))].sort((a, b) => posisi(a) - posisi(b));
  return kode.map((k) => ({
    kode: k,
    nama: SHEET_PENYAKIT[k] ?? k,
    sampel: sampel.filter((s) => s.penyakit_kode === k),
  }));
}

export function namaFile(tahun: number, triwulan: Triwulan | null, penyakit: string | null): string {
  const bagian = ["LAPORAN BIOREPOSITORI"];
  if (penyakit) bagian.push(SHEET_PENYAKIT[penyakit] ?? penyakit);
  if (triwulan) bagian.push(`TW ${LABEL_TRIWULAN[triwulan]}`);
  bagian.push(String(tahun));
  return `${bagian.join(" ")}.xlsx`;
}
