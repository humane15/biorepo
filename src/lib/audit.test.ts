import { describe, expect, it } from "vitest";
import { bacaFilterAudit, rentangTanggal, urlAudit, subjekAudit } from "./audit";

describe("bacaFilterAudit", () => {
  it("membaca filter yang sah", () => {
    expect(
      bacaFilterAudit({
        dari: "2026-12-01",
        sampai: "2026-12-05",
        aksi: "PINJAM",
        pengguna: "11111111-1111-1111-1111-111111111111",
        nomor: " 11 16a ",
        halaman: "3",
      }),
    ).toEqual({
      dari: "2026-12-01",
      sampai: "2026-12-05",
      aksi: "PINJAM",
      pengguna: "11111111-1111-1111-1111-111111111111",
      nomor: "1116A",
      halaman: 3,
    });
  });

  it("mengabaikan nilai yang tidak sah", () => {
    expect(bacaFilterAudit({ dari: "kemarin", aksi: "HAPUS", pengguna: "x", halaman: "-1" })).toEqual({
      dari: null,
      sampai: null,
      aksi: null,
      pengguna: null,
      nomor: null,
      halaman: 1,
    });
  });

  it("mengenali aksi kosongkan well lama", () => {
    expect(bacaFilterAudit({ aksi: "KOSONGKAN_LAMA" }).aksi).toBe("KOSONGKAN_LAMA");
  });
});

describe("rentangTanggal", () => {
  it("memakai WIB dan tanggal akhir inklusif", () => {
    expect(rentangTanggal("2026-12-01", "2026-12-05")).toEqual({
      mulai: "2026-11-30T17:00:00.000Z",
      akhir: "2026-12-05T17:00:00.000Z",
    });
    expect(rentangTanggal(null, null)).toEqual({ mulai: null, akhir: null });
  });
});

describe("urlAudit", () => {
  it("mempertahankan filter saat pindah halaman", () => {
    const f = bacaFilterAudit({ aksi: "PINJAM", nomor: "1116" });
    expect(urlAudit(f, 2)).toBe("/audit?aksi=PINJAM&nomor=1116&halaman=2");
    expect(urlAudit(bacaFilterAudit({}), 1)).toBe("/audit");
  });
});

describe("subjekAudit", () => {
  const kosong = {
    aksi: "IMPORT", no_sampel: null, tahun: null, jenis: null, urutan: null, kode_lokasi: null, kode_lama: null,
  };

  it("menyebut tabung, sampel, rak, atau data lama yang terkena aksi", () => {
    expect(subjekAudit({ ...kosong, no_sampel: "1116", tahun: 2026, jenis: "ALIQUOT", urutan: 2 })).toBe("1116/2026 Aliquot 2");
    expect(subjekAudit({ ...kosong, aksi: "HAPUS_SAMPEL", no_sampel: "1116", tahun: 2026 })).toBe("1116/2026");
    expect(subjekAudit({ ...kosong, aksi: "ATUR_RAK", kode_lokasi: "Shelf 5 Rak 4" })).toBe("Shelf 5 Rak 4");
    expect(subjekAudit({ ...kosong, aksi: "KOSONGKAN_LAMA", kode_lama: "A101" })).toBe("Data lama A101");
  });
});
