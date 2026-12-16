import { describe, expect, it } from "vitest";
import { geserBox, isiPerBox, kelompokRak, kunciBox } from "@/lib/freezer";

describe("kelompokRak", () => {
  const rak = [
    { shelf: 2, rak: 2, penyakit_kode: "ILI" },
    { shelf: 2, rak: 1, penyakit_kode: "HPV" },
    { shelf: 2, rak: 3, penyakit_kode: "ILI" },
    { shelf: 1, rak: 1, penyakit_kode: "TB" },
  ];

  it("menggabungkan rak bersebelahan dengan penyakit yang sama, termasuk rak kosong", () => {
    expect(kelompokRak(rak, 2)).toEqual([
      { kode: "HPV", lebar: 1 },
      { kode: "ILI", lebar: 2 },
      { kode: null, lebar: 1 },
    ]);
  });

  it("tidak menggabungkan penyakit sama yang terpisah rak lain", () => {
    const terpisah = [
      { shelf: 4, rak: 1, penyakit_kode: "A" },
      { shelf: 4, rak: 2, penyakit_kode: "B" },
      { shelf: 4, rak: 3, penyakit_kode: "A" },
      { shelf: 4, rak: 4, penyakit_kode: "A" },
    ];
    expect(kelompokRak(terpisah, 4).map((k) => [k.kode, k.lebar])).toEqual([["A", 1], ["B", 1], ["A", 2]]);
  });

  it("shelf tanpa penyakit menjadi satu kelompok kosong", () => {
    expect(kelompokRak([], 3)).toEqual([{ kode: null, lebar: 4 }]);
  });
});

describe("isiPerBox", () => {
  it("menghitung well terisi per posisi box", () => {
    const boxes = [
      { id: 7, shelf: 1, rak: 2, slot: 3, no_box: 1 },
      { id: 8, shelf: 1, rak: 2, slot: 3, no_box: 2 },
    ];
    expect(isiPerBox(new Map([[7, new Set([1, 2, 81])]]), boxes)).toEqual({ [kunciBox(1, 2, 3, 1)]: 3 });
  });
});

describe("geserBox", () => {
  const b = (shelf: number, rak: number, slot: number, box: number) => ({ shelf, rak, slot, box });

  it("ke kanan melewati batas rak", () => expect(geserBox(b(1, 1, 4, 2), "ArrowRight")).toEqual(b(1, 2, 1, 2)));
  it("ke kiri melewati batas rak", () => expect(geserBox(b(1, 2, 1, 2), "ArrowLeft")).toEqual(b(1, 1, 4, 2)));
  it("ke bawah masuk shelf di bawahnya", () => expect(geserBox(b(5, 1, 1, 3), "ArrowDown")).toEqual(b(4, 1, 1, 1)));
  it("ke atas masuk shelf di atasnya", () => expect(geserBox(b(4, 1, 1, 1), "ArrowUp")).toEqual(b(5, 1, 1, 3)));
  it("berhenti di tepi freezer", () => {
    expect(geserBox(b(5, 1, 1, 1), "ArrowUp")).toBeNull();
    expect(geserBox(b(1, 4, 4, 3), "ArrowRight")).toBeNull();
    expect(geserBox(b(1, 4, 4, 3), "ArrowDown")).toBeNull();
    expect(geserBox(b(1, 1, 1, 1), "ArrowLeft")).toBeNull();
  });
  it("mengabaikan tombol lain", () => expect(geserBox(b(1, 1, 1, 1), "Enter")).toBeNull());
});
