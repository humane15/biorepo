import { describe, expect, it } from "vitest";
import { jumlahAkanPindah, labelRak, rakMilik, saranPindah, type RakPenyakit } from "./rak";

const r = (...pasangan: [number, number][]) => pasangan.map(([shelf, rak]) => ({ shelf, rak }));

describe("labelRak", () => {
  it("meringkas rak berurutan, dan menyebut shelf saja bila keempat raknya dipakai", () => {
    expect(labelRak(r([4, 1], [4, 2]))).toBe("Shelf 4 Rak 1-2");
    expect(labelRak(r([3, 1], [3, 2], [3, 3], [3, 4], [5, 4]))).toBe("Shelf 3, Shelf 5 Rak 4");
    expect(labelRak(r([4, 3], [4, 1]))).toBe("Shelf 4 Rak 1, 3");
  });

  it("penyakit tanpa rak", () => {
    expect(labelRak([])).toBe("Belum ada rak");
  });
});

describe("rakMilik", () => {
  it("hanya rak penyakit itu, urut shelf lalu rak", () => {
    const rak: RakPenyakit[] = [
      { shelf: 5, rak: 4, penyakit_kode: "HPV" },
      { shelf: 2, rak: 1, penyakit_kode: "ILI" },
      { shelf: 3, rak: 2, penyakit_kode: "HPV" },
      { shelf: 3, rak: 1, penyakit_kode: "HPV" },
    ];
    expect(rakMilik(rak, "HPV").map((x) => [x.shelf, x.rak])).toEqual([[3, 1], [3, 2], [5, 4]]);
  });
});

describe("jumlahAkanPindah", () => {
  it("menghitung tabung yang tidak cocok dengan penyakit baru rak itu", () => {
    const isi = { shelf: 3, rak: 1, penyakit_kode: "HPV", data_lama: 9, per_penyakit: { HPV: 3, ILI: 2 } };
    expect(jumlahAkanPindah(isi, "ILI")).toBe(3);
    expect(jumlahAkanPindah(isi, null)).toBe(5);
  });
});

describe("saranPindah", () => {
  const boxes = [{ id: 1, freezer: "C2", shelf: 3, rak: 1, slot: 1, no_box: 1 }];
  const rak: RakPenyakit[] = [{ shelf: 3, rak: 1, penyakit_kode: "HPV" }];
  const tabung = (id: string, sampel_id: string, penyakit_kode = "HPV") => ({ id, sampel_id, penyakit_kode });
  const well = (m: ReturnType<typeof saranPindah>) => Object.fromEntries([...m].map(([id, p]) => [id, p.well]));

  it("tabung sampel yang sama berdampingan, dan tidak ada well yang disarankan dua kali", () => {
    const hasil = saranPindah(
      [tabung("a1", "a"), tabung("b1", "b"), tabung("a2", "a")], boxes, rak, new Map([[1, new Set([1, 3])]]),
    );
    expect(well(hasil)).toEqual({ a1: 4, a2: 5, b1: 2 });
  });

  it("tabung tanpa tempat tidak mendapat saran", () => {
    expect(saranPindah([tabung("t1", "t", "TB")], boxes, rak, new Map()).size).toBe(0);
  });

  it("saran yang sudah tampil tidak berubah selama well-nya masih kosong", () => {
    const daftar = [tabung("a1", "a"), tabung("b1", "b")];
    const awal = saranPindah(daftar, boxes, rak, new Map([[1, new Set([1])]]));
    expect(well(awal)).toEqual({ a1: 2, b1: 3 });
    // Well 1 baru dikosongkan: saran lama tetap, karena petugas mungkin sedang memegang tabungnya.
    expect(well(saranPindah(daftar, boxes, rak, new Map(), awal))).toEqual({ a1: 2, b1: 3 });
    // Well 2 diambil orang lain: hanya saran itu yang berganti.
    expect(well(saranPindah(daftar, boxes, rak, new Map([[1, new Set([2])]]), awal))).toEqual({ a1: 1, b1: 3 });
    // Rak berganti penyakit: saran lama tidak berlaku.
    expect(saranPindah(daftar, boxes, [], new Map(), awal).size).toBe(0);
  });
});
