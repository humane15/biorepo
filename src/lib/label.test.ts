import { describe, expect, it } from "vitest";
import { bacaIdSampel, bagiLembar } from "./label";

describe("bagiLembar", () => {
  it("membagi per lembar", () => {
    const l = bagiLembar([1, 2, 3, 4, 5], 1, 2);
    expect(l).toEqual([[1, 2], [3, 4], [5]]);
  });

  it("melewati posisi stiker yang sudah terpakai", () => {
    expect(bagiLembar(["a", "b"], 3, 4)).toEqual([[null, null, "a", "b"]]);
  });

  it("nilai mulai yang aneh dibatasi", () => {
    expect(bagiLembar(["a"], 0, 4)).toEqual([["a"]]);
    expect(bagiLembar(["a"], 99, 4)).toEqual([[null, null, null, "a"]]);
  });
});

describe("bacaIdSampel", () => {
  const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

  it("daftar UUID dipisah koma, tanpa duplikat", () => {
    expect(bacaIdSampel(`${id(1)},${id(2)},${id(1)}`)).toEqual([id(1), id(2)]);
  });

  it("menolak isi yang bukan UUID, kosong, atau lebih dari 100", () => {
    expect(bacaIdSampel(`${id(1)},abc`)).toBeNull();
    expect(bacaIdSampel("")).toBeNull();
    expect(bacaIdSampel(undefined)).toBeNull();
    expect(bacaIdSampel([id(1), id(2)])).toBeNull();
    expect(bacaIdSampel(Array.from({ length: 100 }, (_, i) => id(i)).join())).toHaveLength(100);
    expect(bacaIdSampel(Array.from({ length: 101 }, (_, i) => id(i)).join())).toBeNull();
  });
});
