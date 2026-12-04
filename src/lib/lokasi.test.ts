import { describe, expect, it } from "vitest";
import { formatKodeLokasi, parseKodeLokasi, posisiGrid } from "./lokasi";

describe("formatKodeLokasi", () => {
  it("membentuk kode sesuai contoh prompt", () => {
    expect(
      formatKodeLokasi({ freezer: "C2", shelf: 1, rak: 1, slot: 1, no_box: 3, well: 5 }),
    ).toBe("C21113-05");
  });

  it("well dua digit tidak diberi nol tambahan", () => {
    expect(
      formatKodeLokasi({ freezer: "C2", shelf: 2, rak: 4, slot: 4, no_box: 3, well: 81 }),
    ).toBe("C22443-81");
  });

  it("menolak lokasi di luar struktur freezer", () => {
    expect(() =>
      formatKodeLokasi({ freezer: "C2", shelf: 6, rak: 1, slot: 1, no_box: 1, well: 1 }),
    ).toThrow();
    expect(() =>
      formatKodeLokasi({ freezer: "C2", shelf: 1, rak: 1, slot: 1, no_box: 1, well: 82 }),
    ).toThrow();
  });
});

describe("parseKodeLokasi", () => {
  it("membaca kode yang dipakai di file KODE BIOREPO", () => {
    expect(parseKodeLokasi("C21132-65")).toEqual({
      freezer: "C2",
      shelf: 1,
      rak: 1,
      slot: 3,
      no_box: 2,
      well: 65,
    });
  });

  it("menerima huruf kecil dan spasi dari barcode scanner", () => {
    expect(parseKodeLokasi(" c21113-05 ")?.well).toBe(5);
  });

  it("bolak-balik dengan formatKodeLokasi", () => {
    const kode = "C23412-09";
    expect(formatKodeLokasi(parseKodeLokasi(kode)!)).toBe(kode);
  });

  it("mengembalikan null untuk kode tidak sah", () => {
    expect(parseKodeLokasi("A101")).toBeNull();
    expect(parseKodeLokasi("C21113-5")).toBeNull();
    expect(parseKodeLokasi("C26113-05")).toBeNull();
    expect(parseKodeLokasi("C21114-05")).toBeNull();
    expect(parseKodeLokasi("C21113-00")).toBeNull();
  });
});

describe("posisiGrid", () => {
  it("well 1 di kiri atas, 9 di kanan atas, 81 di kanan bawah", () => {
    expect(posisiGrid(1)).toEqual({ baris: 1, kolom: 1 });
    expect(posisiGrid(9)).toEqual({ baris: 1, kolom: 9 });
    expect(posisiGrid(10)).toEqual({ baris: 2, kolom: 1 });
    expect(posisiGrid(81)).toEqual({ baris: 9, kolom: 9 });
  });
});
