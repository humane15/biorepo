import { describe, expect, it } from "vitest";
import {
  bagiMenurutAksi,
  cocokkanKode,
  gabungDaftar,
  kunciKueri,
  pisahKode,
  terapkanAksi,
  type TabungMassal,
} from "./mutasiMassal";

function t(
  id: string,
  no: string,
  jenis: TabungMassal["jenis"],
  status: TabungMassal["status"],
  kode: string,
  tahun = 2026,
  urutan = 1,
): TabungMassal {
  return {
    id,
    no_sampel: no,
    tahun,
    jenis,
    urutan,
    status,
    penyakit: "ILI",
    beku_cair: 0,
    kode_lokasi: kode,
  };
}

const KANDIDAT = [
  t("a", "1116", "DNA_RNA", "MENUNGGU", "C21132-68"),
  t("b", "1116", "RAW", "MENUNGGU", "C21132-69"),
  t("c", "1200", "DNA_RNA", "TERSIMPAN", "C21132-70"),
  t("d", "1300", "DNA_RNA", "DIDISTRIBUSI", "C21132-71"),
  t("e", "1116", "DNA_RNA", "TERSIMPAN", "C21211-01", 2025),
];

describe("pisahKode", () => {
  it("memecah per baris, koma, spasi; huruf besar; tanpa duplikat", () => {
    expect(pisahKode("1116\n c21132-70, 2026-1116-raw ;1116\n\n")).toEqual([
      "1116",
      "C21132-70",
      "2026-1116-RAW",
    ]);
  });
});

describe("kunciKueri", () => {
  it("memisahkan kode lokasi dan nomor sampel untuk kueri", () => {
    expect(kunciKueri(["C21132-70", "2026-1116-RAW", "1200"])).toEqual({
      kodeLokasi: ["C21132-70"],
      nomor: ["1116", "1200"],
    });
  });
});

describe("cocokkanKode", () => {
  it("nomor sampel mengambil semua tabungnya (semua tahun)", () => {
    const h = cocokkanKode(["1116"], KANDIDAT);
    expect(h.tabung.map((x) => x.id)).toEqual(["a", "b", "e"]);
  });

  it("ID tabung mengambil tepat satu tabung", () => {
    expect(cocokkanKode(["2026-1116-RAW"], KANDIDAT).tabung.map((x) => x.id)).toEqual(["b"]);
  });

  it("ID aliquot kedua tidak tertukar dengan aliquot pertama", () => {
    const aliquot = [
      t("x", "1500", "ALIQUOT", "TERSIMPAN", "C23111-05"),
      t("y", "1500", "ALIQUOT", "TERSIMPAN", "C23111-06", 2026, 2),
    ];
    expect(cocokkanKode(["2026-1500-ALIQUOT-2"], aliquot).tabung.map((x) => x.id)).toEqual(["y"]);
    expect(cocokkanKode(["2026-1500-ALIQUOT"], aliquot).tabung.map((x) => x.id)).toEqual(["x"]);
    expect(cocokkanKode(["1500"], aliquot).tabung.map((x) => x.id)).toEqual(["x", "y"]);
  });

  it("kode lokasi hanya tabung yang masih di freezer", () => {
    expect(cocokkanKode(["C21132-70"], KANDIDAT).tabung.map((x) => x.id)).toEqual(["c"]);
    expect(cocokkanKode(["C21132-71"], KANDIDAT)).toEqual({ tabung: [], tidakDitemukan: ["C21132-71"] });
  });

  it("tanpa duplikat dan melaporkan yang tidak ditemukan", () => {
    const h = cocokkanKode(["2026-1116-DNA_RNA", "C21132-68", "9999"], KANDIDAT);
    expect(h.tabung.map((x) => x.id)).toEqual(["a"]);
    expect(h.tidakDitemukan).toEqual(["9999"]);
  });
});

describe("gabungDaftar", () => {
  it("menambahkan yang baru saja", () => {
    expect(gabungDaftar([KANDIDAT[0]], [KANDIDAT[0], KANDIDAT[1]]).map((x) => x.id)).toEqual(["a", "b"]);
  });
});

describe("bagiMenurutAksi", () => {
  it("konfirmasi simpan hanya untuk yang menunggu", () => {
    const b = bagiMenurutAksi(KANDIDAT, "SIMPAN", "petugas");
    expect(b.bisa.map((x) => x.id)).toEqual(["a", "b"]);
    expect(b.tidakBisa.map((x) => [x.tabung.id, x.alasan])).toEqual([
      ["c", "Status tersimpan"],
      ["d", "Status didistribusi"],
      ["e", "Status tersimpan"],
    ]);
  });

  it("petugas tidak bisa memusnahkan", () => {
    expect(bagiMenurutAksi(KANDIDAT, "MUSNAH", "petugas").bisa).toEqual([]);
    expect(bagiMenurutAksi(KANDIDAT, "MUSNAH", "admin").bisa.map((x) => x.id)).toEqual(["a", "b", "c", "e"]);
  });
});

describe("terapkanAksi", () => {
  it("mengikuti trigger: pinjam menambah beku-cair", () => {
    const x = terapkanAksi(KANDIDAT[2], "PINJAM");
    expect([x.status, x.beku_cair]).toEqual(["DIPINJAM", 1]);
    expect(terapkanAksi(x, "KEMBALI").status).toBe("TERSIMPAN");
    expect(terapkanAksi(KANDIDAT[0], "SIMPAN").status).toBe("TERSIMPAN");
  });
});
