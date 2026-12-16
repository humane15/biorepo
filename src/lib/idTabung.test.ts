import { describe, expect, it } from "vitest";
import { formatIdTabung, labelTabung, parseIdTabung } from "./idTabung";

describe("ID tabung", () => {
  it("format TAHUN-NOMOR-JENIS", () => {
    expect(formatIdTabung({ tahun: 2026, no_sampel: "1116", jenis: "RAW", urutan: 1 })).toBe("2026-1116-RAW");
    expect(formatIdTabung({ tahun: 2026, no_sampel: "1116", jenis: "DNA_RNA", urutan: 1 })).toBe(
      "2026-1116-DNA_RNA",
    );
  });

  it("parse bolak-balik, termasuk input scanner huruf kecil", () => {
    expect(parseIdTabung("2026-1116-DNA_RNA")).toEqual({
      tahun: 2026,
      no_sampel: "1116",
      jenis: "DNA_RNA",
      urutan: 1,
    });
    expect(parseIdTabung(" 2026-1116-raw ")?.jenis).toBe("RAW");
  });

  it("menolak teks yang bukan ID tabung", () => {
    expect(parseIdTabung("C21113-05")).toBeNull();
    expect(parseIdTabung("1116")).toBeNull();
    expect(parseIdTabung("2026--RAW")).toBeNull();
    expect(parseIdTabung("2026-1116-PLASMA")).toBeNull();
  });

  const aliquot2 = { tahun: 2026, no_sampel: "1116", jenis: "ALIQUOT", urutan: 2 } as const;

  it("urutan 1 tidak memakai akhiran, supaya label lama tetap sah", () => {
    expect(formatIdTabung({ ...aliquot2, jenis: "RAW", urutan: 1 })).toBe("2026-1116-RAW");
    expect(parseIdTabung("2026-1116-RAW")).toEqual({ ...aliquot2, jenis: "RAW", urutan: 1 });
  });

  it("urutan kedua dan seterusnya memakai akhiran", () => {
    expect(formatIdTabung(aliquot2)).toBe("2026-1116-ALIQUOT-2");
    expect(parseIdTabung(" 2026-1116-aliquot-2 ")).toEqual(aliquot2);
    expect(parseIdTabung("2026-1116-ALIQUOT-10")?.urutan).toBe(10);
  });

  it("akhiran yang tidak pernah dicetak ditolak", () => {
    for (const x of ["0", "1", "02"]) expect(parseIdTabung(`2026-1116-RAW-${x}`)).toBeNull();
  });
});

describe("labelTabung", () => {
  it("menyebut urutan hanya bila lebih dari satu", () => {
    expect(labelTabung({ jenis: "ALIQUOT", urutan: 1 })).toBe("Aliquot");
    expect(labelTabung({ jenis: "ALIQUOT", urutan: 2 })).toBe("Aliquot 2");
  });
});
