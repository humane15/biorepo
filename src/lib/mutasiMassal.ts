/** Logika murni untuk halaman Input & Mutasi (aksi massal). */
import { aksiTersedia, LABEL_STATUS, type AksiPetugas } from "@/lib/aksi";
import { formatIdTabung } from "@/lib/idTabung";
import { formatKodeLokasi } from "@/lib/lokasi";
import { kenaliPencarian } from "@/lib/pencarian";
import { STATUS_DI_FREEZER } from "@/lib/peta";
import type { JenisTabung, Peran, StatusTabung } from "@/types/database";

export type TabungMassal = {
  id: string;
  no_sampel: string;
  tahun: number;
  jenis: JenisTabung;
  urutan: number;
  status: StatusTabung;
  penyakit: string;
  beku_cair: number;
  kode_lokasi: string | null;
};

/** Kolom v_tabung yang dibutuhkan halaman ini. */
export const KOLOM_TABUNG_MASSAL = "id, no_sampel, tahun, jenis, urutan, status, penyakit, beku_cair, kode_lokasi";

/** Memecah teks tempelan / hasil scan menjadi daftar kode unik (urutan dipertahankan). */
export function pisahKode(teks: string): string[] {
  const hasil: string[] = [];
  const sudah = new Set<string>();
  for (const bagian of teks.split(/[\s,;]+/)) {
    const k = bagian.trim().toUpperCase();
    if (k && !sudah.has(k)) {
      sudah.add(k);
      hasil.push(k);
    }
  }
  return hasil;
}

/** Kunci kueri untuk mengambil kandidat tabung dari v_tabung. */
export function kunciKueri(kode: string[]): { kodeLokasi: string[]; nomor: string[] } {
  const kodeLokasi = new Set<string>();
  const nomor = new Set<string>();
  for (const k of kode) {
    const p = kenaliPencarian(k);
    if (p.jenis === "lokasi") kodeLokasi.add(formatKodeLokasi(p.lokasi));
    else if (p.jenis === "idTabung") nomor.add(p.id.no_sampel);
    else if (p.jenis === "nomor") nomor.add(p.nomor);
  }
  return { kodeLokasi: [...kodeLokasi], nomor: [...nomor] };
}

export type HasilCocok = { tabung: TabungMassal[]; tidakDitemukan: string[] };

/**
 * Mencocokkan kode ke tabung.
 * - kode lokasi → tabung yang masih di freezer di well itu
 * - ID tabung (2026-1116-RAW) → tepat satu tabung
 * - nomor sampel → semua tabung sampel itu (semua tahun)
 */
export function cocokkanKode(kode: string[], kandidat: TabungMassal[]): HasilCocok {
  const ditemukan = new Map<string, TabungMassal>();
  const tidakDitemukan: string[] = [];

  for (const k of kode) {
    const p = kenaliPencarian(k);
    let cocok: TabungMassal[] = [];
    if (p.jenis === "lokasi") {
      const kodeLokasi = formatKodeLokasi(p.lokasi);
      cocok = kandidat.filter((t) => t.kode_lokasi === kodeLokasi && STATUS_DI_FREEZER.includes(t.status));
    } else if (p.jenis === "idTabung") {
      cocok = kandidat.filter(
        (t) =>
          t.tahun === p.id.tahun &&
          t.no_sampel === p.id.no_sampel &&
          t.jenis === p.id.jenis &&
          t.urutan === p.id.urutan,
      );
    } else if (p.jenis === "nomor") {
      cocok = kandidat.filter((t) => t.no_sampel === p.nomor);
    }
    if (cocok.length === 0 && p.jenis !== "kosong") tidakDitemukan.push(k);
    for (const t of cocok) ditemukan.set(t.id, t);
  }

  return { tabung: [...ditemukan.values()], tidakDitemukan };
}

/** Menggabungkan daftar lama dengan tabung baru tanpa duplikat (yang baru di bawah). */
export function gabungDaftar(lama: TabungMassal[], baru: TabungMassal[]): TabungMassal[] {
  const ada = new Set(lama.map((t) => t.id));
  return [...lama, ...baru.filter((t) => !ada.has(t.id))];
}

export type PembagianAksi = {
  bisa: TabungMassal[];
  tidakBisa: { tabung: TabungMassal; alasan: string }[];
};

/** Memisahkan tabung yang bisa dan tidak bisa diproses dengan aksi tertentu. */
export function bagiMenurutAksi(tabung: TabungMassal[], aksi: AksiPetugas, peran: Peran): PembagianAksi {
  const hasil: PembagianAksi = { bisa: [], tidakBisa: [] };
  for (const t of tabung) {
    if (aksiTersedia(t.status, peran).includes(aksi)) hasil.bisa.push(t);
    else hasil.tidakBisa.push({ tabung: t, alasan: `Status ${LABEL_STATUS[t.status].toLowerCase()}` });
  }
  return hasil;
}

export const idTabungDari = (t: TabungMassal) => formatIdTabung(t);

const STATUS_SESUDAH: Record<Exclude<AksiPetugas, "PINDAH">, StatusTabung> = {
  SIMPAN: "TERSIMPAN",
  PINJAM: "DIPINJAM",
  KEMBALI: "TERSIMPAN",
  DISTRIBUSI: "DIDISTRIBUSI",
  MUSNAH: "DIMUSNAHKAN",
};

/** Status tabung di daftar setelah aksi berhasil (sama dengan trigger proses_mutasi). */
export function terapkanAksi(t: TabungMassal, aksi: Exclude<AksiPetugas, "PINDAH">): TabungMassal {
  return {
    ...t,
    status: STATUS_SESUDAH[aksi],
    beku_cair: aksi === "PINJAM" ? t.beku_cair + 1 : t.beku_cair,
  };
}
