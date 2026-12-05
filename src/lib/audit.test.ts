import { describe, expect, it } from "vitest";
import { bacaFilterAudit, rentangTanggal, urlAudit } from "./audit";

describe("bacaFilterAudit", () => {
  it("membaca filter yang sah", () => {
    expect(
      bacaFilterAudit({
        dari: "2026-12-01",
        sampai: "2026-12-05",
        aksi: "PINJAM",
        pengguna: "11111111-1111-1111-1111-111111111111",
        nomor: " 1116 ",
        halaman: "3",
      }),
    ).toEqual({
      dari: "2026-12-01",
      sampai: "2026-12-05",
      aksi: "PINJAM",
      pengguna: "11111111-1111-1111-1111-111111111111",
      nomor: "1116",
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
