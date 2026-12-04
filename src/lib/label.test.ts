import { describe, expect, it } from "vitest";
import { bagiLembar } from "./label";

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
