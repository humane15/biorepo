import { describe, expect, it } from "vitest";
import {
  petaDariJson,
  tempatkan,
  type BoxPenempatan,
  type PetaTerisi,
} from "./penempatan";
import type { RakPenyakit } from "./rak";

/** Semua box seperti di database: 5 shelf × 4 rak × 4 slot × 3 box, id berurutan. */
function semuaBox(): BoxPenempatan[] {
  const boxes: BoxPenempatan[] = [];
  let id = 1;
  for (let shelf = 1; shelf <= 5; shelf++)
    for (let rak = 1; rak <= 4; rak++)
      for (let slot = 1; slot <= 4; slot++)
        for (let no_box = 1; no_box <= 3; no_box++)
          boxes.push({ id: id++, freezer: "C2", shelf, rak, slot, no_box });
  return boxes;
}

const BOXES = semuaBox();
/** Penyakit P1..P5 masing-masing memiliki satu shelf penuh. */
const RAK: RakPenyakit[] = [1, 2, 3, 4, 5].flatMap((shelf) =>
  [1, 2, 3, 4].map((rak) => ({ shelf, rak, penyakit_kode: `P${shelf}` })),
);
const idBox = (shelf: number, rak: number, slot: number, no_box: number) =>
  BOXES.find((b) => b.shelf === shelf && b.rak === rak && b.slot === slot && b.no_box === no_box)!
    .id;

/** Mengisi n well pertama secara berurutan di sebuah shelf (seperti well lama). */
function isiBerurutan(shelf: number, n: number): PetaTerisi {
  const peta: PetaTerisi = new Map();
  const boxes = BOXES.filter((b) => b.shelf === shelf);
  for (let i = 0; i < n; i++) {
    const box = boxes[Math.floor(i / 81)];
    const set = peta.get(box.id) ?? new Set<number>();
    set.add((i % 81) + 1);
    peta.set(box.id, set);
  }
  return peta;
}

const kode = (hasil: ReturnType<typeof tempatkan>, kunci: string) =>
  hasil.posisi.get(kunci)?.map((p) => p.kode_lokasi);

describe("tempatkan", () => {
  it("freezer kosong: mulai dari C2s111-01 dan tabung satu sampel berdampingan", () => {
    const h = tempatkan(
      [
        { kunci: "A", penyakit_kode: "P1", jumlahTabung: 2 },
        { kunci: "B", penyakit_kode: "P1", jumlahTabung: 1 },
        { kunci: "C", penyakit_kode: "P2", jumlahTabung: 3 },
      ],
      BOXES,
      RAK,
      new Map(),
    );
    expect(kode(h, "A")).toEqual(["C21111-01", "C21111-02"]);
    expect(kode(h, "B")).toEqual(["C21111-03"]);
    expect(kode(h, "C")).toEqual(["C22111-01", "C22111-02", "C22111-03"]);
    expect(h.gagal).toEqual([]);
  });

  it("melewati well lama: Shelf 1 berisi 632 well → mulai C21132-66", () => {
    const h = tempatkan([{ kunci: "A", penyakit_kode: "P1", jumlahTabung: 1 }], BOXES, RAK, isiBerurutan(1, 632));
    expect(kode(h, "A")).toEqual(["C21132-66"]);
  });

  it("melewati well lama: Shelf 2 berisi 357 well → mulai C22122-34", () => {
    const h = tempatkan([{ kunci: "A", penyakit_kode: "P2", jumlahTabung: 1 }], BOXES, RAK, isiBerurutan(2, 357));
    expect(kode(h, "A")).toEqual(["C22122-34"]);
  });

  it("mengisi celah kosong lebih dulu bila cukup untuk semua tabung sampel", () => {
    const b = idBox(1, 1, 1, 1);
    const terisi: PetaTerisi = new Map([[b, new Set([1, 2, 4, 5, 6])]]);
    const h = tempatkan(
      [
        { kunci: "dua", penyakit_kode: "P1", jumlahTabung: 2 }, // celah well 3 hanya 1, jadi ke 7-8
        { kunci: "satu", penyakit_kode: "P1", jumlahTabung: 1 }, // masuk celah well 3
      ],
      BOXES,
      RAK,
      terisi,
    );
    expect(kode(h, "dua")).toEqual(["C21111-07", "C21111-08"]);
    expect(kode(h, "satu")).toEqual(["C21111-03"]);
  });

  it("tidak memecah sampel ke dua box: sisa 1 well, sampel 2 tabung pindah ke box berikutnya", () => {
    const h = tempatkan([{ kunci: "A", penyakit_kode: "P3", jumlahTabung: 2 }], BOXES, RAK, isiBerurutan(3, 80));
    expect(kode(h, "A")).toEqual(["C23112-01", "C23112-02"]);
  });

  it("urutan box: box 1-3 di slot 1, lalu slot 2, lalu rak berikutnya", () => {
    const penuh = (n: number) => isiBerurutan(4, n);
    const satu = (n: number) =>
      kode(tempatkan([{ kunci: "A", penyakit_kode: "P4", jumlahTabung: 1 }], BOXES, RAK, penuh(n)), "A")![0];
    expect(satu(81)).toBe("C24112-01");
    expect(satu(81 * 3)).toBe("C24121-01");
    expect(satu(81 * 12)).toBe("C24211-01");
  });

  it("tidak mengubah peta terisi milik pemanggil", () => {
    const terisi: PetaTerisi = new Map();
    tempatkan([{ kunci: "A", penyakit_kode: "P1", jumlahTabung: 2 }], BOXES, RAK, terisi);
    expect(terisi.size).toBe(0);
  });

  it("shelf penuh: sampel masuk daftar gagal, sampel lain tetap ditempatkan", () => {
    const kapasitas = 4 * 4 * 3 * 81;
    const h = tempatkan(
      [
        { kunci: "penuh", penyakit_kode: "P5", jumlahTabung: 1 },
        { kunci: "aman", penyakit_kode: "P1", jumlahTabung: 1 },
      ],
      BOXES,
      RAK,
      isiBerurutan(5, kapasitas),
    );
    expect(h.gagal).toEqual(["penuh"]);
    expect(kode(h, "aman")).toEqual(["C21111-01"]);
  });
});

describe("tempatkan menurut rak", () => {
  const satu = (penyakit_kode: string, rak: RakPenyakit[], terisi: PetaTerisi = new Map()) =>
    tempatkan([{ kunci: "A", penyakit_kode, jumlahTabung: 1 }], BOXES, rak, terisi);

  it("penyakit yang berbagi shelf hanya memakai raknya sendiri", () => {
    expect(kode(satu("DIF", [{ shelf: 4, rak: 3, penyakit_kode: "DIF" }]), "A")).toEqual(["C24311-01"]);
  });

  it("melanjutkan ke rak tambahan di shelf lain setelah shelf utama penuh", () => {
    const rak = [...RAK.filter((r) => r.shelf === 3), { shelf: 5, rak: 4, penyakit_kode: "P3" }];
    expect(kode(satu("P3", rak, isiBerurutan(3, 3888)), "A")).toEqual(["C25411-01"]);
  });

  it("penyakit tanpa rak masuk daftar gagal", () => {
    expect(satu("KUL", RAK).gagal).toEqual(["A"]);
  });
});

describe("petaDariJson", () => {
  it("membaca keluaran fungsi peta_terisi()", () => {
    const peta = petaDariJson({ "3": [1, 2], "10": [81] });
    expect(peta.get(3)).toEqual(new Set([1, 2]));
    expect(peta.get(10)?.has(81)).toBe(true);
    expect(petaDariJson(null).size).toBe(0);
  });
});
