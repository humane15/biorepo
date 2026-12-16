import { describe, expect, it } from "vitest";
import { kenaliPencarian } from "./pencarian";

describe("kenaliPencarian", () => {
  it("kode lokasi", () => {
    const p = kenaliPencarian("c21113-05");
    expect(p.jenis).toBe("lokasi");
    if (p.jenis === "lokasi") expect(p.lokasi.well).toBe(5);
  });

  it("ID tabung dari scan barcode", () => {
    expect(kenaliPencarian("2026-1116-RAW")).toEqual({
      jenis: "idTabung",
      id: { tahun: 2026, no_sampel: "1116", jenis: "RAW", urutan: 1 },
    });
  });

  it("selain itu dianggap nomor sampel", () => {
    expect(kenaliPencarian(" 1116 ")).toEqual({ jenis: "nomor", nomor: "1116" });
    expect(kenaliPencarian("hpv 12a")).toEqual({ jenis: "nomor", nomor: "HPV12A" });
    expect(kenaliPencarian("1116.0")).toEqual({ jenis: "nomor", nomor: "1116" });
    expect(kenaliPencarian("   ")).toEqual({ jenis: "kosong" });
  });
});
