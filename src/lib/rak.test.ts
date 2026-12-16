import { describe, expect, it } from "vitest";
import { labelRak, rakMilik, type RakPenyakit } from "./rak";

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
