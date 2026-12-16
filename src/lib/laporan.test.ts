import { describe, expect, it } from "vitest";
import { bulanTriwulan, nomorBulan, triwulanDari } from "./bulan";
import { batasAtas, gabungPerBulan } from "./dashboard";
import { gabungkanSheet, parseSheet } from "./excel/parser";
import {
  barisSheet,
  HEADER_LAPORAN,
  kelompokSheet,
  namaFile,
  saringLaporan,
  type SampelLaporan,
} from "./laporan";

function s(no: string, bulan: string, kode: string, tabung: SampelLaporan["tabung"]): SampelLaporan {
  return {
    no_sampel: no,
    tahun: 2026,
    bulan_terima: bulan,
    jenis_pemeriksaan: { ILI: "PCR IS", HPV: "PCR HPV", TB: "PCR TB" }[kode] ?? "PCR",
    hasil: "Negatif",
    subtipe: no === "1116" ? "Positif Victoria" : null,
    penyakit_kode: kode,
    created_at: "2026-12-05T00:00:00Z",
    tabung,
  };
}

const DATA = [
  s("1116", "April", "ILI", [
    { jenis: "DNA_RNA", kode_lokasi: "C21132-68", status: "TERSIMPAN" },
    { jenis: "RAW", kode_lokasi: "C21132-69", status: "DIPINJAM" },
  ]),
  s("2204", "Juni", "TB", [{ jenis: "DNA_RNA", kode_lokasi: "C24111-20", status: "MENUNGGU" }]),
  s("3001", "Juli", "HPV", [{ jenis: "DNA_RNA", kode_lokasi: "C22122-34", status: "TERSIMPAN" }]),
  s("3002", "Bulan?", "HPV", [{ jenis: "SLIDE", kode_lokasi: "C22122-35", status: "TERSIMPAN" }]),
];

describe("bulan", () => {
  it("mengenali variasi penulisan", () => {
    expect(["April", " juni ", "Agt", "Nopember", "Pebruari", "Des.", "xyz", null].map(nomorBulan)).toEqual([
      4, 6, 8, 11, 2, 12, null, null,
    ]);
  });
  it("triwulan", () => {
    expect(bulanTriwulan(2)).toEqual([4, 5, 6]);
    expect([1, 3, 4, 12].map(triwulanDari)).toEqual([1, 1, 2, 4]);
  });
});

describe("saringLaporan", () => {
  it("menyaring per triwulan; bulan tak dikenal hanya ikut saat semua", () => {
    expect(saringLaporan(DATA, 2).map((x) => x.no_sampel)).toEqual(["1116", "2204"]);
    expect(saringLaporan(DATA, 3).map((x) => x.no_sampel)).toEqual(["3001"]);
    expect(saringLaporan(DATA, null)).toHaveLength(4);
  });
});

describe("barisSheet", () => {
  it("header seperti file instalasi + kolom lokasi/status", () => {
    const b = barisSheet([DATA[0]]);
    expect(b[0]).toEqual([...HEADER_LAPORAN]);
    expect(b[1]).toEqual([
      1, "April", 1116, "PCR IS", "v", null, "v", "Negatif", "Positif Victoria",
      "C21132-68", "Tersimpan", "C21132-69", "Dipinjam", null, null, null, null, null,
    ]);
  });

  it("kolom aliquot di paling akhir, supaya kolom lama tidak bergeser", () => {
    expect(HEADER_LAPORAN.slice(9, 15)).toEqual([
      "KODE LOKASI DNA/RNA", "STATUS DNA/RNA", "KODE LOKASI RAW", "STATUS RAW", "KODE LOKASI SLIDE", "STATUS SLIDE",
    ]);
    expect(HEADER_LAPORAN.slice(15)).toEqual(["KODE LOKASI ALIQUOT", "STATUS ALIQUOT", "JUMLAH ALIQUOT"]);
  });

  it("beberapa tabung berjenis sama digabung dalam satu sel dan dihitung", () => {
    const b = barisSheet([
      s("4001", "Mei", "HPV", [
        { jenis: "RAW", kode_lokasi: "C23111-03", status: "TERSIMPAN" },
        { jenis: "RAW", kode_lokasi: "C23111-04", status: "TERSIMPAN" },
        { jenis: "ALIQUOT", kode_lokasi: "C23111-05", status: "TERSIMPAN" },
        { jenis: "ALIQUOT", kode_lokasi: "C23111-06", status: "DIPINJAM" },
      ]),
    ]);
    expect(b[1][6]).toBe(2);
    expect(b[1].slice(11, 13)).toEqual(["C23111-03, C23111-04", "Tersimpan, Tersimpan"]);
    expect(b[1].slice(15)).toEqual(["C23111-05, C23111-06", "Tersimpan, Dipinjam", 2]);
  });

  it("dibaca kembali oleh parser import Tahap 2 tanpa error (format kompatibel)", () => {
    const sheets = kelompokSheet(DATA).map((sh) => parseSheet(sh.nama, barisSheet(sh.sampel)));
    expect(sheets.flatMap((x) => x.masalah)).toEqual([]);
    const g = gabungkanSheet(sheets);
    expect(g.sampel.map((x) => [x.no_sampel, x.penyakit_kode, x.tabung.join("+"), x.subtipe])).toEqual([
      ["1116", "ILI", "DNA_RNA+RAW", "Positif Victoria"],
      ["3001", "HPV", "DNA_RNA", null],
      ["3002", "HPV", "SLIDE", null],
      ["2204", "TB", "DNA_RNA", null],
    ]);
  });
});

describe("kelompokSheet dan namaFile", () => {
  it("urutan sheet seperti file instalasi", () => {
    expect(kelompokSheet(DATA).map((x) => x.nama)).toEqual(["ILI SARI", "HPV", "TB"]);
  });
  it("penyakit baru mendapat sheet sendiri setelah sheet lama", () => {
    const data = ["KUL", "DIF", "TB", "FIL"].map((kode) => s(kode, "Mei", kode, []));
    expect(kelompokSheet(data).map((x) => x.nama)).toEqual(["TB", "DIFTERI", "FILARIA", "KULTUR BAKTERI"]);
  });
  it("nama file sesuai filter", () => {
    expect(namaFile(2026, 2, null)).toBe("LAPORAN BIOREPOSITORI TW II 2026.xlsx");
    expect(namaFile(2026, null, "MAL")).toBe("LAPORAN BIOREPOSITORI MALARIA 2026.xlsx");
  });
});

describe("dashboard", () => {
  it("gabungPerBulan menyatukan variasi dan menambah Lainnya bila perlu", () => {
    const t = gabungPerBulan([
      { bulan_terima: "Juni", jumlah_sampel: 3, jumlah_tabung: 4 },
      { bulan_terima: "juni ", jumlah_sampel: 1, jumlah_tabung: 1 },
      { bulan_terima: "?", jumlah_sampel: 1, jumlah_tabung: 2 },
    ]);
    expect(t).toHaveLength(13);
    expect(t[5]).toMatchObject({ label: "Jun", jumlah_sampel: 4, jumlah_tabung: 5 });
    expect(t[12]).toMatchObject({ label: "Lainnya", jumlah_tabung: 2 });
    expect(gabungPerBulan([])).toHaveLength(12);
  });
  it("batasAtas membulatkan", () => {
    expect([0, 7, 31, 459, 1000].map(batasAtas)).toEqual([1, 10, 50, 500, 1000]);
  });
});
