/**
 * Menyusun pratinjau dan data simpan untuk import. Fungsi murni.
 */
import type { SampelExcel } from "@/lib/excel/parser";
import { tempatkan, type BoxPenempatan, type PetaTerisi, type Posisi } from "@/lib/penempatan";
import { pesanIzin } from "@/lib/peran";
import type { JenisTabung, Penyakit } from "@/types/database";

export type SampelSiap = SampelExcel & {
  posisi: (Posisi & { jenis: JenisTabung })[];
};

export type RingkasanPenyakit = {
  kode: string;
  nama: string;
  shelf: number;
  jumlahSampel: number;
  tabung: Record<JenisTabung, number>;
  kodePertama: string | null;
  kodeTerakhir: string | null;
};

export type Pratinjau = {
  siap: SampelSiap[];
  /** Sudah ada di database untuk tahun yang dipilih. */
  duplikatDb: SampelExcel[];
  /** Shelf penuh atau penyakit tidak ada di tabel penyakit. */
  gagal: { sampel: SampelExcel; alasan: string }[];
  ringkasan: RingkasanPenyakit[];
  jumlahTabung: number;
};

export function susunPratinjau(input: {
  sampel: SampelExcel[];
  penyakit: Pick<Penyakit, "kode" | "nama" | "shelf">[];
  boxes: BoxPenempatan[];
  terisi: PetaTerisi;
  nomorDiDb: Set<string>;
}): Pratinjau {
  const penyakitPerKode = new Map(input.penyakit.map((p) => [p.kode, p]));
  const duplikatDb: SampelExcel[] = [];
  const gagal: Pratinjau["gagal"] = [];
  const calon: SampelExcel[] = [];

  for (const s of input.sampel) {
    if (input.nomorDiDb.has(s.no_sampel)) duplikatDb.push(s);
    else if (!penyakitPerKode.has(s.penyakit_kode)) {
      gagal.push({ sampel: s, alasan: `Penyakit ${s.penyakit_kode} belum ada di tabel penyakit` });
    } else calon.push(s);
  }

  const hasil = tempatkan(
    calon.map((s) => ({
      kunci: s.no_sampel,
      shelf: penyakitPerKode.get(s.penyakit_kode)!.shelf,
      jumlahTabung: s.tabung.length,
    })),
    input.boxes,
    input.terisi,
  );

  const siap: SampelSiap[] = [];
  for (const s of calon) {
    const posisi = hasil.posisi.get(s.no_sampel);
    if (!posisi) {
      gagal.push({
        sampel: s,
        alasan: `Shelf ${penyakitPerKode.get(s.penyakit_kode)!.shelf} penuh`,
      });
      continue;
    }
    siap.push({ ...s, posisi: posisi.map((p, i) => ({ ...p, jenis: s.tabung[i] })) });
  }

  const ringkasan: RingkasanPenyakit[] = [];
  for (const p of [...input.penyakit].sort((a, b) => a.shelf - b.shelf)) {
    const milik = siap.filter((s) => s.penyakit_kode === p.kode);
    if (milik.length === 0) continue;
    const tabung: Record<JenisTabung, number> = { DNA_RNA: 0, RAW: 0, ALIQUOT: 0, SLIDE: 0 };
    for (const s of milik) for (const j of s.tabung) tabung[j]++;
    const semuaKode = milik.flatMap((s) => s.posisi.map((x) => x.kode_lokasi)).sort();
    ringkasan.push({
      kode: p.kode,
      nama: p.nama,
      shelf: p.shelf,
      jumlahSampel: milik.length,
      tabung,
      kodePertama: semuaKode[0] ?? null,
      kodeTerakhir: semuaKode.at(-1) ?? null,
    });
  }

  return {
    siap,
    duplikatDb,
    gagal,
    ringkasan,
    jumlahTabung: siap.reduce((n, s) => n + s.posisi.length, 0),
  };
}

/** Data untuk fungsi import_sampel (p_sampel). */
export function dataSimpan(siap: SampelSiap[]) {
  return siap.map((s) => ({
    no_sampel: s.no_sampel,
    penyakit_kode: s.penyakit_kode,
    jenis_pemeriksaan: s.jenis_pemeriksaan,
    bulan_terima: s.bulan_terima,
    hasil: s.hasil,
    subtipe: s.subtipe,
    tabung: s.posisi.map((p) => ({ jenis: p.jenis, box_id: p.box_id, well: p.well })),
  }));
}

/** Menerjemahkan kode error dari fungsi import_sampel menjadi pesan untuk petugas. */
export function pesanErrorImport(pesan: string | undefined): {
  jenis: "well_terisi" | "duplikat" | "lain";
  teks: string;
} {
  const [kode, nilai] = (pesan ?? "").split(":");
  switch (kode) {
    case "WELL_TERISI":
      return {
        jenis: "well_terisi",
        teks: `Well ${nilai} baru saja terisi oleh import lain. Posisi sudah dihitung ulang. Periksa pratinjau, lalu simpan lagi.`,
      };
    case "DUPLIKAT":
      return {
        jenis: "duplikat",
        teks: `Sampel ${nilai} baru saja diimpor oleh petugas lain. Pratinjau sudah diperbarui. Periksa lalu simpan lagi.`,
      };
    case "BOX_TIDAK_SESUAI":
      return { jenis: "lain", teks: `Posisi sampel ${nilai} tidak sesuai shelf penyakitnya.` };
    case "PENYAKIT_TIDAK_DIKENAL":
      return { jenis: "lain", teks: `Kode penyakit ${nilai} tidak ada di database.` };
    case "TANPA_TABUNG":
      return { jenis: "lain", teks: `Sampel ${nilai} tidak punya tabung.` };
    case "TAHUN_TIDAK_VALID":
      return { jenis: "lain", teks: "Tahun tidak valid." };
    case "DATA_KOSONG":
      return { jenis: "lain", teks: "Tidak ada sampel yang bisa disimpan." };
    case "TIDAK_LOGIN":
      return { jenis: "lain", teks: "Sesi login berakhir. Muat ulang halaman lalu masuk lagi." };
    default:
      if (pesanIzin(pesan)) return { jenis: "lain", teks: pesanIzin(pesan)! };
      return {
        jenis: "lain",
        teks: `Gagal menyimpan: ${pesan || "kesalahan tidak diketahui"}. Tidak ada data yang tersimpan.`,
      };
  }
}
